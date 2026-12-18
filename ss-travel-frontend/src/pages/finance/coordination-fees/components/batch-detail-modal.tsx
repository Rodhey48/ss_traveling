import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { CoordinationFeeBatch } from '@/types';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Phone,
  Send,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { formatRupiah } from '../utils';

interface BatchDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  batchDetail: CoordinationFeeBatch | null;
}

export const BatchDetailModal: React.FC<BatchDetailModalProps> = ({
  open,
  onOpenChange,
  batchDetail,
}) => {
  const [copiedWA, setCopiedWA] = useState(false);

  const copyToClipboard = (text?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedWA(true);
    toast.success('Rincian format WhatsApp berhasil disalin ke clipboard!');
    setTimeout(() => setCopiedWA(false), 3000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-background border border-border/70 rounded-2xl shadow-xl p-0 overflow-hidden max-h-[90vh] flex flex-col">
        <DialogHeader className="p-5 pb-3 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-base font-bold flex items-center gap-2 text-foreground">
                <FileText className="w-5 h-5 text-primary" />
                Rincian Batch #{batchDetail?.batchNo}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Rincian SPJ yang dilunasi dan format teks ringkasan untuk
                koordinator lapangan.
              </DialogDescription>
            </div>
            <Badge
              variant="default"
              className="text-[10px] bg-emerald-600 font-semibold gap-1"
            >
              <CheckCircle2 className="w-3 h-3" /> Lunas Terposting
            </Badge>
          </div>
        </DialogHeader>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Ringkasan Header Batch */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3.5 bg-muted/20 border border-border/60 rounded-xl text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">
                Tanggal Transfer:
              </span>
              <span className="font-mono font-semibold text-foreground">
                {batchDetail?.paymentDate}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">
                Penerima Korlap:
              </span>
              <span className="font-semibold text-foreground">
                {batchDetail?.coordinatorName}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">
                Rekening Asal Bank:
              </span>
              <span className="text-foreground">
                {batchDetail?.bankAccount?.name || 'Bank Kantor'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">
                Ref Transfer Bank:
              </span>
              <span
                className="font-mono font-bold text-foreground truncate block"
                title={batchDetail?.referenceNumber || '-'}
              >
                {batchDetail?.referenceNumber || '-'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">
                Total Ditransfer:
              </span>
              <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                {formatRupiah(batchDetail?.totalAmount)}
              </span>
            </div>
          </div>

          {/* Jurnal Pelunasan GL */}
          <div className="p-3 bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-muted-foreground font-medium">
                Jurnal Pelunasan GL:
              </span>
              {batchDetail?.journal?.journalNo ? (
                <Badge
                  variant="outline"
                  className="font-mono text-xs font-bold border-blue-400 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60"
                >
                  📖 {batchDetail.journal.journalNo} (
                  {batchDetail.journal.status})
                </Badge>
              ) : batchDetail?.journalId ? (
                <span className="font-mono text-xs text-foreground font-medium">
                  ID: {batchDetail.journalId}
                </span>
              ) : (
                <span className="text-muted-foreground text-xs">-</span>
              )}
            </div>
            {batchDetail?.journal?.journalNo && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  navigator.clipboard.writeText(
                    batchDetail.journal!.journalNo,
                  );
                  toast.success(
                    `Nomor jurnal ${batchDetail.journal!.journalNo} disalin!`,
                  );
                }}
                className="h-6 text-[11px] gap-1 px-2 text-blue-700 dark:text-blue-300 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 w-fit"
              >
                <Copy className="w-3 h-3" /> Salin No. Jurnal
              </Button>
            )}
          </div>

          {batchDetail?.coordinatorBankName && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs flex items-center justify-between">
              <div>
                <span className="text-muted-foreground block text-[11px]">
                  Rekening Bank Tujuan Penerima:
                </span>
                <span className="font-bold font-mono text-foreground">
                  {batchDetail.coordinatorBankName} -{' '}
                  {batchDetail.coordinatorBankAccountNo}
                </span>{' '}
                <span className="text-muted-foreground font-semibold">
                  (A.N. {batchDetail.coordinatorBankAccountHolder})
                </span>
              </div>
              {batchDetail.coordinatorPhone && (
                <a
                  href={`https://wa.me/${batchDetail.coordinatorPhone.replace(/^0/, '62').replace(/\D/g, '')}?text=${encodeURIComponent(batchDetail.whatsappRemittanceText || '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs"
                >
                  <Phone className="w-3.5 h-3.5" /> Kirim via WhatsApp
                </a>
              )}
            </div>
          )}

          {/* Kotak Format Teks WhatsApp Siap Kirim */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-emerald-600" /> Format Pesan
                WhatsApp ke Koordinator:
              </Label>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  copyToClipboard(batchDetail?.whatsappRemittanceText)
                }
                className="h-7 text-[11px] font-medium border-emerald-500/60 text-emerald-700 dark:text-emerald-300 gap-1 bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-100"
              >
                {copiedWA ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Tersalin!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Salin Teks WA
                  </>
                )}
              </Button>
            </div>
            <pre className="p-3.5 bg-slate-900 text-slate-100 text-xs font-mono rounded-xl overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-48 border border-slate-800">
              {batchDetail?.whatsappRemittanceText || 'Memuat teks...'}
            </pre>
          </div>

          {/* Tabel Rincian SPJ dalam Batch */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Rincian SPJ Perjalanan dalam Batch Ini (
              {batchDetail?.items?.length || 0} SPJ):
            </Label>
            <div className="border border-border/60 rounded-xl overflow-hidden bg-background">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
                  <TableRow>
                    <TableHead className="text-[11px] font-semibold">
                      No. SPJ &amp; Bus
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold">
                      Rute
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold text-center">
                      Tiket
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold text-right">
                      Tarif
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold text-right">
                      Total Fee
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!batchDetail?.items || batchDetail.items.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-center py-4 text-xs text-muted-foreground"
                      >
                        Tidak ada rincian item SPJ.
                      </TableCell>
                    </TableRow>
                  ) : (
                    batchDetail.items.map((item, idx) => (
                      <TableRow key={item.id} className="hover:bg-muted/20">
                        <TableCell className="text-xs font-mono font-semibold">
                          {idx + 1}. {item.spj?.spjNo || 'SPJ'} (
                          {item.spj?.vehicle?.plateNumber || 'Bus'})
                        </TableCell>
                        <TableCell className="text-xs">
                          {item.spjLeg
                            ? `${item.spjLeg.origin} ➔ ${item.spjLeg.destination}`
                            : '-'}
                        </TableCell>
                        <TableCell className="text-xs text-center font-mono font-bold">
                          {item.ticketCount} Pax
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono text-muted-foreground">
                          {formatRupiah(item.feePerPax)}
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono font-bold text-foreground">
                          {formatRupiah(item.totalFee)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border/50 flex justify-end">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
