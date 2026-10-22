import { useState, useMemo, useCallback, useEffect } from 'react';
import type { FileCategory, SortField, SortDirection, ViewMode, StoredFile } from '../types/files';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

let globalFiles: StoredFile[] = [];
const subscribers = new Set<(files: StoredFile[]) => void>();

function setGlobalFiles(updater: (prev: StoredFile[]) => StoredFile[]) {
  globalFiles = updater(globalFiles);
  subscribers.forEach((sub) => sub(globalFiles));
}

function getFileCategory(file: File): FileCategory {
  const type = file.type.toLowerCase();
  if (
    type.startsWith('application/pdf') ||
    type.startsWith('application/msword') ||
    type.startsWith('application/vnd.') ||
    type.startsWith('text/')
  ) {
    return 'documents';
  }
  if (type.startsWith('image/')) {
    return 'images';
  }
  if (type.startsWith('video/')) {
    return 'videos';
  }
  return 'documents';
}

export function useFiles() {
  const [files, setFiles] = useState<StoredFile[]>(globalFiles);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<FileCategory>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isLoading] = useState(false);
  const [error] = useState<string | null>(null);

  useEffect(() => {
    subscribers.add(setFiles);
    return () => {
      subscribers.delete(setFiles);
    };
  }, []);

  const addFile = useCallback((file: File): StoredFile => {
    const storedFile: StoredFile = {
      id: generateId(),
      file,
      uploadedAt: new Date(),
      owner: localStorage.getItem('user_name') || 'Me',
    };
    setGlobalFiles((prev) => [storedFile, ...prev]);
    return storedFile;
  }, []);

  const removeFile = useCallback((id: string) => {
    setGlobalFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const toggleSortDirection = useCallback(() => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  }, []);

  const filteredAndSortedFiles = useMemo(() => {
    let result = [...files];

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter((f) =>
        f.file.name.toLowerCase().includes(query)
      );
    }

    // Filter by category
    if (category !== 'all') {
      result = result.filter((f) => getFileCategory(f.file) === category);
    }

    // Sort
    result.sort((a, b) => {
      let comparison: number;

      switch (sortField) {
        case 'name':
          comparison = a.file.name.localeCompare(b.file.name);
          break;
        case 'size':
          comparison = a.file.size - b.file.size;
          break;
        case 'date':
        default:
          comparison = a.uploadedAt.getTime() - b.uploadedAt.getTime();
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [files, searchQuery, category, sortField, sortDirection]);

  return {
    files: filteredAndSortedFiles,
    allFiles: files,
    searchQuery,
    setSearchQuery,
    category,
    setCategory,
    sortField,
    setSortField,
    sortDirection,
    toggleSortDirection,
    viewMode,
    setViewMode,
    isLoading,
    error,
    addFile,
    removeFile,
  };
}
