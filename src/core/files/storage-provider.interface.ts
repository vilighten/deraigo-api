export interface UploadResult {
  publicId: string;
  url: string;
  secureUrl: string;
  format?: string;
  resourceType?: string;
  width?: number;
  height?: number;
  bytes?: number;
}

export interface StorageProvider {
  upload(
    fileBuffer: Buffer,
    folder: string,
    fileName: string,
  ): Promise<UploadResult>;
  /** resourceType matters for non-image assets (video/raw) — Cloudinary
   * defaults to 'image' and fails to delete anything else without it. */
  delete(publicId: string, resourceType?: string): Promise<void>;
  /** Signed direct-upload payload so large files skip the API server entirely. */
  getSignedUploadParams(
    folder: string,
  ): Promise<Record<string, string | number>>;
}
