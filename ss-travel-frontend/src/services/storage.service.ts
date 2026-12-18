import api from '@/lib/axiosClient';
import type { BaseResponse } from '@/types';

export interface UploadedFileResponse {
  url: string;
  key: string;
  originalName: string;
  mimeType: string;
  size: number;
  driver: 'gcs' | 'local';
}

export const StorageService = {
  /**
   * Mengunggah satu file ke Google Cloud Storage / Local Storage
   */
  uploadFile: async (
    file: File,
    folder: string = 'general',
  ): Promise<BaseResponse<UploadedFileResponse>> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post<BaseResponse<UploadedFileResponse>>(
      `api/v1/storage/upload?folder=${encodeURIComponent(folder)}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return response.data;
  },

  /**
   * Mengunggah banyak file sekaligus
   */
  uploadMultiple: async (
    files: File[],
    folder: string = 'general',
  ): Promise<BaseResponse<UploadedFileResponse[]>> => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    const response = await api.post<BaseResponse<UploadedFileResponse[]>>(
      `api/v1/storage/upload-multiple?folder=${encodeURIComponent(folder)}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return response.data;
  },

  /**
   * Menghapus file dari storage berdasarkan URL atau key
   */
  deleteFile: async (
    fileKeyOrUrl: string,
  ): Promise<BaseResponse<{ deleted: boolean }>> => {
    const response = await api.delete<BaseResponse<{ deleted: boolean }>>(
      'api/v1/storage',
      {
        data: { fileKeyOrUrl },
      },
    );
    return response.data;
  },
};
