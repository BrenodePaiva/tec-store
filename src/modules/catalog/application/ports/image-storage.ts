import type { CategoryImageContentType } from '@/modules/catalog/domain/image';

export type PresignedUpload = {
  uploadUrl: string;
  publicUrl: string;
};

export interface ImageStorage {
  /** Whether the URL points to an object managed by this storage adapter. */
  isManagedUrl(url: string): boolean;
  createPresignedUpload(input: { contentType: CategoryImageContentType }): Promise<PresignedUpload>;
  /** Returns `false` when the URL is not managed by us (nothing to delete). */
  delete(url: string): Promise<boolean>;
}
