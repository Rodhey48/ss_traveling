import api from '@/lib/axiosClient';
import type { BaseResponse, PublicHoliday, PublicHolidayFormData } from '@/types';

export const PublicHolidayService = {
  /**
   * Mengambil daftar hari libur nasional & cuti bersama
   */
  getPublicHolidays: async (params?: {
    year?: number;
    startDate?: string;
    endDate?: string;
    search?: string;
    type?: string;
    isLeave?: boolean;
    isActive?: boolean;
  }): Promise<PublicHoliday[]> => {
    const res = await api.get<BaseResponse<PublicHoliday[]>>('api/v1/public-holidays', {
      params,
    });
    return res.data.data || [];
  },

  /**
   * Mengambil detail hari libur berdasarkan ID
   */
  getPublicHoliday: async (id: string): Promise<PublicHoliday> => {
    const res = await api.get<BaseResponse<PublicHoliday>>(`api/v1/public-holidays/${id}`);
    return res.data.data;
  },

  /**
   * Tambah hari libur secara manual
   */
  createPublicHoliday: async (
    data: PublicHolidayFormData,
  ): Promise<PublicHoliday> => {
    const res = await api.post<BaseResponse<PublicHoliday>>(
      'api/v1/public-holidays',
      data,
    );
    return res.data.data;
  },

  /**
   * Perbarui hari libur
   */
  updatePublicHoliday: async (
    id: string,
    data: Partial<PublicHolidayFormData>,
  ): Promise<PublicHoliday> => {
    const res = await api.put<BaseResponse<PublicHoliday>>(
      `api/v1/public-holidays/${id}`,
      data,
    );
    return res.data.data;
  },

  /**
   * Hapus hari libur
   */
  deletePublicHoliday: async (
    id: string,
  ): Promise<{ status: boolean; message: string }> => {
    const res = await api.delete<BaseResponse<{ status: boolean; message: string }>>(
      `api/v1/public-holidays/${id}`,
    );
    return res.data.data;
  },

  /**
   * Sinkronisasi hari libur dari API eksternal (dengan batas waktu 5 detik di backend)
   */
  syncPublicHolidays: async (
    year: number = new Date().getFullYear(),
  ): Promise<{
    syncedCount: number;
    message: string;
    holidays: PublicHoliday[];
  }> => {
    const res = await api.post<
      BaseResponse<{
        syncedCount: number;
        message: string;
        holidays: PublicHoliday[];
      }>
    >('api/v1/public-holidays/sync', { year });
    return res.data.data;
  },
};
