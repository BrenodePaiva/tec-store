import type { CategoryImageContentType } from '@/modules/catalog/domain/image';

export type PresignedUpload = {
  uploadUrl: string;
  fields: Record<string, string>;
  publicUrl: string;
};

export type ManagedObject = {
  key: string;
  url: string;
  lastModified: Date;
};

export interface ImageStorage {
  /** Whether the URL points to an object managed by this storage adapter. */
  isManagedUrl(url: string): boolean;
  createPresignedUpload(input: {
    contentType: CategoryImageContentType;
    size: number;
  }): Promise<PresignedUpload>;
  listManagedObjects(): Promise<ManagedObject[]>;
  /** Returns `false` when the URL is not managed by us (nothing to delete). */
  delete(url: string): Promise<boolean>;
}
