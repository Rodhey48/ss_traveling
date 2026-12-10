import axiosClient from '@/lib/axiosClient';
import type {
  BaseResponse,
  TransactionTemplate,
  TransactionTemplateFormData,
  TemplateDocumentType,
} from '@/types';

export const TransactionTemplateService = {
  /**
   * Mengambil daftar template transaksi dengan filter dokumen/kategori
   */
  async getTemplates(params?: {
    documentType?: TemplateDocumentType;
    category?: string;
    isActive?: boolean;
    search?: string;
  }): Promise<BaseResponse<TransactionTemplate[]>> {
    const res = await axiosClient.get('api/v1/finance/transaction-templates', { params });
    return res.data;
  },

  /**
   * Mengambil detail template transaksi berdasarkan ID
   */
  async getTemplateById(id: string): Promise<BaseResponse<TransactionTemplate>> {
    const res = await axiosClient.get(`api/v1/finance/transaction-templates/${id}`);
    return res.data;
  },

  /**
   * Membuat template transaksi baru
   */
  async createTemplate(
    data: TransactionTemplateFormData,
  ): Promise<BaseResponse<TransactionTemplate>> {
    const res = await axiosClient.post('api/v1/finance/transaction-templates', data);
    return res.data;
  },

  /**
   * Memperbarui konfigurasi template transaksi
   */
  async updateTemplate(
    id: string,
    data: Partial<TransactionTemplateFormData>,
  ): Promise<BaseResponse<TransactionTemplate>> {
    const res = await axiosClient.put(`api/v1/finance/transaction-templates/${id}`, data);
    return res.data;
  },

  /**
   * Toggle status aktif/non-aktif template transaksi
   */
  async toggleStatus(id: string): Promise<BaseResponse<TransactionTemplate>> {
    const res = await axiosClient.put(
      `api/v1/finance/transaction-templates/${id}/toggle-status`,
    );
    return res.data;
  },

  /**
   * Menghapus template transaksi non-sistem
   */
  async deleteTemplate(
    id: string,
  ): Promise<BaseResponse<{ success: boolean; message: string }>> {
    const res = await axiosClient.delete(`api/v1/finance/transaction-templates/${id}`);
    return res.data;
  },
};
