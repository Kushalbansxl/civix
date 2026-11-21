/**
 * Storage abstraction. The rest of the app only talks to `StorageProvider`,
 * so moving from Cloudinary to S3/R2 later means writing one new driver.
 */
export type StoredImage = {
  /** Provider key, needed to delete or transform the image later. */
  publicId: string;
  /** Public URL to display the image. */
  url: string;
  width: number | null;
  height: number | null;
  bytes: number;
  format: string;
};

export type UploadImageInput = {
  data: Buffer;
  /** Validated MIME type, e.g. "image/jpeg". */
  contentType: string;
  /** Logical folder, e.g. "issues". */
  folder: string;
};

export interface StorageProvider {
  readonly name: string;
  uploadImage(input: UploadImageInput): Promise<StoredImage>;
  deleteImage(publicId: string): Promise<void>;
}
