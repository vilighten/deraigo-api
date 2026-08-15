import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  UploadApiErrorResponse,
  UploadApiResponse,
} from 'cloudinary';
import { Readable } from 'stream';
import { StorageProvider, UploadResult } from './storage-provider.interface';

/**
 * Cloudinary implementation of StorageProvider. Kept behind the interface
 * so switching to S3/R2 later only touches this one file.
 */
@Injectable()
export class CloudinaryStorageProvider
  implements StorageProvider, OnModuleInit
{
  private readonly logger = new Logger(CloudinaryStorageProvider.name);
  private apiKey!: string;
  private apiSecret!: string;
  private cloudName!: string;
  private configured = false;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const cloudName = this.configService.get<string>(
      'upload.cloudinary.cloudName',
    );
    const apiKey = this.configService.get<string>('upload.cloudinary.apiKey');
    const apiSecret = this.configService.get<string>(
      'upload.cloudinary.apiSecret',
    );

    if (!cloudName || !apiKey || !apiSecret) {
      this.logger.warn(
        'Cloudinary credentials are missing — file uploads will fail until configured.',
      );
      return;
    }

    this.cloudName = cloudName;
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    this.configured = true;
    this.logger.log('Cloudinary configured successfully.');
  }

  async upload(
    fileBuffer: Buffer,
    folder: string,
    fileName: string,
  ): Promise<UploadResult> {
    this.assertConfigured();

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: fileName,
          resource_type: 'auto',
        },
        (
          error: UploadApiErrorResponse | undefined,
          result: UploadApiResponse | undefined,
        ) => {
          if (error || !result) {
            const uploadError = error
              ? new Error(error.message ?? 'Cloudinary upload failed.')
              : new Error('Cloudinary upload returned no result.');

            this.logger.error(`Cloudinary upload failed: ${error?.message}`);
            reject(uploadError);
            return;
          }

          this.logger.log(
            `File uploaded to Cloudinary. Public ID: ${result.public_id}, Bytes: ${result.bytes}`,
          );

          resolve({
            publicId: result.public_id,
            url: result.url,
            secureUrl: result.secure_url,
            format: result.format,
            resourceType: result.resource_type,
            width: result.width,
            height: result.height,
            bytes: result.bytes,
          });
        },
      );

      Readable.from(fileBuffer).pipe(uploadStream);
    });
  }

  async delete(
    publicId: string,
    resourceType: string = 'image',
  ): Promise<void> {
    this.assertConfigured();

    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
      });

      if (result?.result !== 'ok') {
        this.logger.warn(
          `Cloudinary delete did not confirm removal. Public ID: ${publicId}, Result: ${result?.result}`,
        );
      } else {
        this.logger.log(`File deleted from Cloudinary. Public ID: ${publicId}`);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to delete file from Cloudinary. Public ID: ${publicId}. Error: ${message}`,
      );
      throw error;
    }
  }

  async getSignedUploadParams(
    folder: string,
  ): Promise<Record<string, string | number>> {
    this.assertConfigured();

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = { timestamp, folder };
    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      this.apiSecret,
    );

    return {
      timestamp,
      folder,
      signature,
      apiKey: this.apiKey,
      cloudName: this.cloudName,
    };
  }

  /** Lightweight connectivity check — used by the /health endpoint. */
  async ping(): Promise<void> {
    this.assertConfigured();
    await cloudinary.api.ping();
  }

  private assertConfigured(): void {
    if (!this.configured) {
      throw new Error(
        'Cloudinary is not configured — check upload.cloudinary.* env vars.',
      );
    }
  }
}
