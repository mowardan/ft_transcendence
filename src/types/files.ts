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

export interface ApiFile {
  id: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface ApiFileListResponse {
  files?: ApiFile[];
  userFiles?: ApiFile[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    has_next_page?: boolean;
    has_previous_page?: boolean;
  };
}
