import api from '@/lib/axiosClient';
import type {
  SpjCoordinationFee,
  CoordinationFeeBatch,
  CoordinatorFeeRule,
  CreateCoordinationFeeBatchFormData,
} from '@/types';

export const CoordinationFeeService = {
  getPendingFees: async (query?: {
    routeId?: string;
    coordinatorId?: string;
    origin?: string;
    destination?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    sortDirection?: 'ASC' | 'DESC';
  }): Promise<SpjCoordinationFee[]> => {
    const response = await api.get('api/v1/finance/coordination-fees/pending', {
      params: query,
    });
    return response.data.data;
  },

  createBatch: async (
    data: CreateCoordinationFeeBatchFormData,
  ): Promise<CoordinationFeeBatch> => {
    const response = await api.post(
      'api/v1/finance/coordination-fees/batches',
      data,
    );
    return response.data.data;
  },

  getBatches: async (query?: {
    dateFrom?: string;
    dateTo?: string;
    sortDirection?: 'ASC' | 'DESC';
  }): Promise<CoordinationFeeBatch[]> => {
    const response = await api.get('api/v1/finance/coordination-fees/batches', {
      params: query,
    });
    return response.data.data;
  },

  getBatchDetail: async (batchId: string): Promise<CoordinationFeeBatch> => {
    const response = await api.get(
      `api/v1/finance/coordination-fees/batches/${batchId}`,
    );
    return response.data.data;
  },

  updateBatch: async (
    batchId: string,
    data: { referenceNumber?: string; receiptUrl?: string; notes?: string },
  ): Promise<CoordinationFeeBatch> => {
    const response = await api.put(
      `api/v1/finance/coordination-fees/batches/${batchId}`,
      data,
    );
    return response.data.data;
  },

  getRules: async (): Promise<CoordinatorFeeRule[]> => {
    const response = await api.get('api/v1/finance/coordination-fees/rules');
    return response.data.data;
  },

  updateRule: async (
    ruleId: string,
    data: { feePerPax: string; coordinatorId?: string; coordinatorUserId?: string },
  ): Promise<CoordinatorFeeRule> => {
    const response = await api.put(
      `api/v1/finance/coordination-fees/rules/${ruleId}`,
      data,
    );
    return response.data.data;
  },

  deleteFee: async (feeId: string): Promise<void> => {
    await api.delete(`api/v1/finance/coordination-fees/${feeId}`);
  },

  updateFee: async (
    feeId: string,
    data: {
      coordinatorId?: string;
      feePerPax?: number;
      ticketCount?: number;
      notes?: string;
    },
  ): Promise<SpjCoordinationFee> => {
    const response = await api.put(
      `api/v1/finance/coordination-fees/${feeId}`,
      data,
    );
    return response.data.data;
  },

  syncSpjFee: async (spjId: string): Promise<SpjCoordinationFee[]> => {
    const response = await api.post(
      `api/v1/finance/coordination-fees/spj/${spjId}/sync`,
    );
    return response.data.data;
  },

  getSpjFees: async (spjId: string): Promise<SpjCoordinationFee[]> => {
    const response = await api.get(
      `api/v1/finance/coordination-fees/spj/${spjId}`,
    );
    return response.data.data;
  },
};
