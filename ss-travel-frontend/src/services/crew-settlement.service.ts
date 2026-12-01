import api from '@/lib/axiosClient';
import type {
  PendingCrewSettlementsResponse,
  CrewSettlementBatch,
  CrewSettlementBatchDetail,
  CreateCrewSettlementBatchFormData,
} from '@/types';

export const CrewSettlementService = {
  getPendingPayments: async (query?: {
    crewId?: string;
    spjId?: string;
    paymentCategory?: string;
    search?: string;
  }): Promise<PendingCrewSettlementsResponse> => {
    const response = await api.get(
      'api/v1/finance/crew-settlements/pending',
      { params: query },
    );
    return response.data.data;
  },

  createBatch: async (
    data: CreateCrewSettlementBatchFormData,
  ): Promise<any> => {
    const response = await api.post(
      'api/v1/finance/crew-settlements/batches',
      data,
    );
    return response.data.data;
  },

  getBatches: async (): Promise<CrewSettlementBatch[]> => {
    const response = await api.get(
      'api/v1/finance/crew-settlements/batches',
    );
    return response.data.data;
  },

  getBatchDetail: async (
    batchNo: string,
  ): Promise<CrewSettlementBatchDetail> => {
    const response = await api.get(
      `api/v1/finance/crew-settlements/batches/${encodeURIComponent(batchNo)}`,
    );
    return response.data.data;
  },
};
