export type FileCategory = 'all' | 'documents' | 'images' | 'videos';

export type SortField = 'date' | 'name' | 'size';

export type SortDirection = 'asc' | 'desc';

export type ViewMode = 'grid' | 'list';

export type SharePermission = 'view' | 'edit';

export interface ApiShare {
  id: number;
  file_id: number;
  recipient_user_id: number;
  permission: string;
  created_at: string;
  expires_at: string;
}

//GET /shared/with-me
export interface SharedWithMeFile {
  id: number;
  share_id: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  expires_at: string;
  permission: string;
}

// GET /shared/by-me
export interface SharedByMeFile {
  id: number;
  share_id: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  expires_at: string;
  permission: string;
  recipient_email: string | null;
}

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
  created_at?: string;
  createdAt?: string;
}

export interface ApiFileListResponse {
  files: ApiFile[];
  pagination: {
    page?: number;
    current_page?: number;
    limit?: number;
    per_page?: number;
    totalItems?: number;
    total_items?: number;
    totalPages?: number;
    total_pages?: number;
    has_next_page: boolean;
    has_previous_page: boolean;
  };
}
