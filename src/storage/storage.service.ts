import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  UploadApiErrorResponse,
  UploadApiResponse,
} from 'cloudinary';
import { Readable } from 'stream';
import { CloudinaryUploadResult } from '../common/interfaces/cloudinary-upload-result.interface';
import { CloudinaryDestroyResult } from '../common/interfaces/cloudinary-destroy-result.interface';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private uploadFolder!: string;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const cloudName = this.configService.get<string>(
      'upload.cloudinary.cloudName',
    );

    const apiKey = this.configService.get<string>('upload.cloudinary.apiKey');

    const apiSecret = this.configService.get<string>(
      'upload.cloudinary.apiSecret',
    );

    this.uploadFolder =
      this.configService.get<string>('upload.cloudinary.folder') ?? 'deraigo';

    if (!cloudName || !apiKey || !apiSecret) {
      this.logger.warn(
        'Cloudinary credentials are missing — file uploads will fail until configured.',
      );
      return;
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    this.logger.log('Cloudinary configured successfully.');
  }

  /**
   * Uploads a file buffer (e.g. from Multer's memoryStorage) to Cloudinary.
   * Uses upload_stream since we're working with in-memory buffers, not file paths.
   */
  async uploadBuffer(
    buffer: Buffer,
    options?: {
      folder?: string;
      publicId?: string;
      resourceType?: 'image' | 'video' | 'raw' | 'auto';
    },
  ): Promise<CloudinaryUploadResult> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: options?.folder ?? this.uploadFolder,
          public_id: options?.publicId,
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

      Readable.from(buffer).pipe(uploadStream);
    });
  }

  /**
   * Deletes a previously uploaded asset by its Cloudinary public_id.
   */
  async delete(
    publicId: string,
    resourceType: 'image' | 'video' | 'raw' = 'image',
  ): Promise<boolean> {
    try {
      // cloudinary's type defs return `any` here, so we assert an explicit
      // shape ourselves rather than letting `any` leak into our code.
      const result = (await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
      })) as CloudinaryDestroyResult;

      const success = result.result === 'ok';

      if (success) {
        this.logger.log(`File deleted from Cloudinary. Public ID: ${publicId}`);
      } else {
        this.logger.warn(
          `Cloudinary delete did not confirm removal. Public ID: ${publicId}, Result: ${result.result}`,
        );
      }

      return success;
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      this.logger.error(
        `Failed to delete file from Cloudinary. Public ID: ${publicId}. Error: ${errorMessage}`,
      );
      return false;
    }
  }

  /**
   * Lightweight connectivity check against the Cloudinary Admin API.
   * Used by the /health endpoint - throws if Cloudinary is unreachable
   * or misconfigured, resolves silently if it's fine.
   */
  async ping(): Promise<void> {
    await cloudinary.api.ping();
  }

  /**
   * Builds a transformed delivery URL without calling the API
   * (useful for thumbnails, resizing, etc).
   */
  getUrl(publicId: string, transformation?: Record<string, unknown>): string {
    return cloudinary.url(publicId, {
      secure: true,
      ...transformation,
    });
  }
}
