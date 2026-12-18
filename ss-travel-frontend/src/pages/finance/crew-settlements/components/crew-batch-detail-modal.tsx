import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { CrewSettlementBatchDetail } from '@/types';
import { BookOpen, Copy, FileCheck2, Send, UserCheck } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { formatRupiah } from '../utils';

interface CrewBatchDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loadingDetail: boolean;
  batchDetail: CrewSettlementBatchDetail | null;
}

export const CrewBatchDetailModal: React.FC<CrewBatchDetailModalProps> = ({
  open,
  onOpenChange,
  loadingDetail,
  batchDetail,
}) => {
  const [copiedWAIndex, setCopiedWAIndex] = useState<number | null>(null);

  const copyWhatsAppText = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedWAIndex(idx);
    toast.success('Pesan WhatsApp berhasil disalin!');
    setTimeout(() => setCopiedWAIndex(null), 2500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader className="border-b pb-3">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-600" />
                <span>Rincian Batch Pembayaran Kru</span>
              </DialogTitle>
              <span className="font-mono text-xs text-muted-foreground">
                Ref: {batchDetail?.batchNo || '-'}
              </span>
            </div>
            <Badge
              variant="outline"
              className="border-emerald-300 text-emerald-700 bg-emerald-50 text-xs font-mono"
            >
              LUNAS TERBAYAR
            </Badge>
          </div>
        </DialogHeader>

        {loadingDetail ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Memuat rincian batch pembayaran...
          </div>
        ) : !batchDetail ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Data batch tidak ditemukan.
          </div>
        ) : (
          <div className="space-y-4 py-2">
            {/* INFO STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl text-xs">
              <div>
                <span className="text-[11px] text-muted-foreground block">
                  Tanggal Transfer
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {batchDetail.paidAt
                    ? new Date(batchDetail.paidAt).toLocaleDateString('id-ID')
                    : '-'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block">
                  Sumber Dana Bank
                </span>
                <span className="font-semibold text-foreground block truncate">
                  {batchDetail.bankName}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono truncate block">
                  {batchDetail.accountNumber}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block">
                  Total Penerima
                </span>
                <span className="font-bold text-foreground block">
                  {batchDetail.totalCrew} Kru ({batchDetail.totalItems} Pos)
                </span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block">
                  Total Ditransfer
                </span>
                <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 block text-sm">
                  {formatRupiah(batchDetail.totalAmount)}
                </span>
              </div>
            </div>

            {/* JURNAL PELUNASAN GL */}
            <div className="p-3 bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-muted-foreground font-medium">
                  Jurnal Pelunasan GL:
                </span>
                {batchDetail.journalNo ? (
                  <Badge
                    variant="outline"
                    className="font-mono text-xs font-bold border-blue-400 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60"
                  >
                    📖 {batchDetail.journalNo} (
                    {batchDetail.journalStatus || 'POSTED'})
                  </Badge>
                ) : batchDetail.journalId ? (
                  <span className="font-mono text-xs text-foreground font-medium">
                    ID: {batchDetail.journalId}
                  </span>
                ) : (
                  <span className="text-muted-foreground text-xs">-</span>
                )}
              </div>
              {batchDetail.journalNo && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    navigator.clipboard.writeText(batchDetail.journalNo!);
                    toast.success(
                      `Nomor jurnal ${batchDetail.journalNo!} disalin!`,
                    );
                  }}
                  className="h-6 text-[11px] gap-1 px-2 text-blue-700 dark:text-blue-300 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 w-fit"
                >
                  <Copy className="w-3 h-3" /> Salin No. Jurnal
                </Button>
              )}
            </div>

            {/* RINCIAN PER PERSONIL & TEMPLATE WHATSAPP */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-purple-600" />
                Format Pesan Konfirmasi WhatsApp ke Masing-Masing Kru:
              </h4>

              <div className="space-y-3">
                {batchDetail.whatsappTemplates?.map((wa, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between border-b pb-2">
                      <div className="flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-purple-600" />
                        <span className="font-bold text-foreground text-sm">
                          {wa.crewName}
                        </span>
                        {wa.phone && (
                          <span className="text-[11px] font-mono text-muted-foreground">
                            ({wa.phone})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-emerald-600">
                          Rp {Number(wa.total).toLocaleString('id-ID')}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyWhatsAppText(wa.text, idx)}
                          className="h-7 text-[11px] gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedWAIndex === idx ? 'Tersalin!' : 'Salin Pesan WA'}
                        </Button>
                      </div>
                    </div>

                    <pre className="p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-800/60 font-mono text-[10px] text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {wa.text}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="border-t pt-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
