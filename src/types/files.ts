export type FileCategory = 'all' | 'documents' | 'images' | 'videos';

export type SortField = 'date' | 'name' | 'size';

export type SortDirection = 'asc' | 'desc';

export type ViewMode = 'grid' | 'list';

export type SharePermission = 'view' | 'edit';

export interface StoredFile {
  id: string;
  file: File;
  uploadedAt: Date;
  owner: string;
}
