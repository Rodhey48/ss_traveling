import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type {
  Coordinator,
  Route,
  SpjCoordinationFee,
  SpjRevenueDeclaration,
} from '@/types';
import {
  Building2,
  Check,
  Coins,
  ExternalLink,
  Landmark,
  Phone,
  RefreshCw,
  RotateCcw,
  Route as RouteIcon,
  Search,
  Send,
  Users,
} from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface PendingFeesTabProps {
  loading: boolean;
  pendingFees: SpjCoordinationFee[];
  availableRoutes: Route[];
  availableCoordinators: Coordinator[];
  selectedRouteId: string;
  setSelectedRouteId: (id: string) => void;
  selectedCoordinatorId: string;
  setSelectedCoordinatorId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
  sortDirection: 'ASC' | 'DESC';
  setSortDirection: (s: 'ASC' | 'DESC') => void;
  isFilterActive: boolean;
  onResetFilters: () => void;
  selectedFeeIds: string[];
  onToggleSelectFee: (id: string) => void;
  onSelectAllPending: () => void;
  onClearSelection: () => void;
  targetCoordinator?: Coordinator;
  selectedTotalAmount: number;
  selectedTotalTickets: number;
  onOpenBatchModal: () => void;
}

export const PendingFeesTab: React.FC<PendingFeesTabProps> = ({
  loading,
  pendingFees,
  availableRoutes,
  availableCoordinators,
  selectedRouteId,
  setSelectedRouteId,
  selectedCoordinatorId,
  setSelectedCoordinatorId,
  searchQuery,
  setSearchQuery,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  sortDirection,
  setSortDirection,
  isFilterActive,
  onResetFilters,
  selectedFeeIds,
  onToggleSelectFee,
  onSelectAllPending,
  onClearSelection,
  targetCoordinator,
  selectedTotalAmount,
  selectedTotalTickets,
  onOpenBatchModal,
}) => {
  return (
    <div className="space-y-4">
      {/* Dynamic Filter Bar */}
      <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs">
        <CardContent className="p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {/* Filter Master Rute Dinamis */}
            <div className="flex items-center gap-1.5 min-w-56">
              <RouteIcon className="w-4 h-4 text-primary shrink-0" />
              <Select value={selectedRouteId} onValueChange={setSelectedRouteId}>
                <SelectTrigger className="h-8.5 text-xs">
                  <SelectValue placeholder="Pilih Master Rute Trayek" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs font-semibold">
                    Semua Rute Trayek
                  </SelectItem>
                  {availableRoutes.map((r) => (
                    <SelectItem key={r.id} value={r.id} className="text-xs">
                      [{r.code}] {r.name} ({r.origin} ➔ {r.destination})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filter Koordinator Lapangan Dinamis */}
            <div className="flex items-center gap-1.5 min-w-56">
              <Users className="w-4 h-4 text-amber-500 shrink-0" />
              <Select
                value={selectedCoordinatorId}
                onValueChange={setSelectedCoordinatorId}
              >
                <SelectTrigger className="h-8.5 text-xs">
                  <SelectValue placeholder="Pilih Koordinator" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs font-semibold">
                    Semua Koordinator Lapangan
                  </SelectItem>
                  {availableCoordinators.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="text-xs">
                      [{c.code}] {c.name}{' '}
                      {c.organizationName ? `(${c.organizationName})` : ''} -{' '}
                      {c.bankName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Search Bar */}
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No. SPJ / Plat Bus / Korlap..."
                className="pl-8 h-8.5 text-xs font-normal"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="whitespace-nowrap">Terbit SPJ dari</span>
                <DatePicker
                  aria-label="Tanggal terbit SPJ mulai"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={setDateFrom}
                  className="h-8.5 w-36 text-xs"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="whitespace-nowrap">sampai</span>
                <DatePicker
                  aria-label="Tanggal terbit SPJ sampai"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={setDateTo}
                  className="h-8.5 w-36 text-xs"
                />
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                Urutkan
              </span>
              <Select
                value={sortDirection}
                onValueChange={(v: 'ASC' | 'DESC') => setSortDirection(v)}
              >
                <SelectTrigger
                  className="h-8.5 w-36 text-xs"
                  aria-label="Urutan tanggal terbit SPJ"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DESC" className="text-xs">
                    Terbaru dahulu
                  </SelectItem>
                  <SelectItem value="ASC" className="text-xs">
                    Terlama dahulu
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isFilterActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="h-8.5 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </Button>
            )}
          </div>

          <div className="text-xs text-muted-foreground font-medium self-end lg:self-center">
            Menampilkan{' '}
            <strong className="text-foreground">{pendingFees.length}</strong> SPJ
            siap bayar
          </div>
        </CardContent>
      </Card>

      {/* Tabel Pending Fees */}
      <Card className="border border-slate-200/80 dark:border-white/10 shadow-2xs overflow-hidden">
        <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              Daftar SPJ Belum Dibayar Koordinasinya
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Centang beberapa SPJ untuk digabungkan ke dalam satu kali transfer
              bank gelondongan. Hanya SPJ yang telah selesai direkonsiliasi Kasir
              Pool (SETTLED) yang siap diproses pelunasan.
            </CardDescription>
          </div>

          {pendingFees.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={onSelectAllPending}
              className="h-7 text-[11px] font-medium border-slate-300 dark:border-zinc-700"
            >
              {selectedFeeIds.length === pendingFees.length
                ? 'Batal Pilih Semua'
                : 'Pilih Semua'}
            </Button>
          )}
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-zinc-900/60">
              <TableRow>
                <TableHead className="w-10 text-center sticky left-0 z-20 bg-slate-50 dark:bg-zinc-900">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={
                      selectedFeeIds.length > 0 &&
                      selectedFeeIds.length === pendingFees.length
                    }
                    aria-label="Pilih semua tagihan uang koordinasi"
                    onClick={onSelectAllPending}
                    className={`w-4 h-4 rounded mx-auto flex items-center justify-center border cursor-pointer transition-colors focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:ring-offset-1 ${
                      selectedFeeIds.length > 0 &&
                      selectedFeeIds.length === pendingFees.length
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : selectedFeeIds.length > 0
                          ? 'bg-amber-100 border-amber-600 text-amber-800'
                          : 'border-slate-300 dark:border-zinc-700 bg-background hover:border-amber-400'
                    }`}
                  >
                    {selectedFeeIds.length > 0 &&
                      selectedFeeIds.length === pendingFees.length && (
                        <Check className="w-3 h-3 stroke-3" />
                      )}
                    {selectedFeeIds.length > 0 &&
                      selectedFeeIds.length < pendingFees.length && (
                        <div className="w-1.5 h-1.5 bg-amber-600 rounded-xs" />
                      )}
                  </button>
                </TableHead>
                <TableHead className="text-xs font-semibold sticky left-10 z-20 bg-slate-50 dark:bg-zinc-900 min-w-44 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                  No. SPJ &amp; Bus
                </TableHead>
                <TableHead className="text-xs font-semibold min-w-32">
                  Tanggal Terbit SPJ
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Rute Perjalanan
                </TableHead>
                <TableHead className="text-xs font-semibold min-w-56">
                  Koordinator Lapangan &amp; Kontak
                </TableHead>
                <TableHead className="text-xs font-semibold min-w-56">
                  Rekening Tujuan Transfer
                </TableHead>
                <TableHead className="text-xs font-semibold text-center">
                  Tiket
                </TableHead>
                <TableHead className="text-xs font-semibold text-right">
                  Tarif / Pax
                </TableHead>
                <TableHead className="text-xs font-semibold text-right">
                  Total Kewajiban
                </TableHead>
                <TableHead className="text-xs font-semibold text-center">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="text-center py-10 text-xs text-muted-foreground"
                  >
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                    Memuat daftar kewajiban koordinasi SPJ...
                  </TableCell>
                </TableRow>
              ) : pendingFees.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="text-center py-12 text-xs text-muted-foreground"
                  >
                    🎉 Tidak ada tagihan uang koordinasi yang tertunda. Seluruh
                    SPJ telah lunas ditransfer gelondongan.
                  </TableCell>
                </TableRow>
              ) : (
                pendingFees.map((fee) => {
                  const isSelected = selectedFeeIds.includes(fee.id);
                  const kor = fee.coordinator;
                  return (
                    <TableRow
                      key={fee.id}
                      onClick={() => onToggleSelectFee(fee.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-amber-50/80 dark:bg-amber-950/30'
                          : 'hover:bg-muted/20'
                      }`}
                    >
                      <TableCell
                        className={`text-center sticky left-0 z-10 ${
                          isSelected
                            ? 'bg-amber-50/95 dark:bg-amber-950/95'
                            : 'bg-white dark:bg-zinc-950'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          aria-label={`Pilih kewajiban uang koordinasi SPJ ${fee.spj?.spjNo || 'SPJ'}`}
                          onClick={() => onToggleSelectFee(fee.id)}
                          onKeyDown={(e) => {
                            if (e.key === ' ' || e.key === 'Enter') {
                              e.preventDefault();
                              onToggleSelectFee(fee.id);
                            }
                          }}
                          className={`w-4 h-4 rounded mx-auto flex items-center justify-center border cursor-pointer transition-colors focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:ring-offset-1 ${
                            isSelected
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'border-slate-300 dark:border-zinc-700 bg-background hover:border-amber-400'
                          }`}
                        >
                          {isSelected && (
                            <Check className="w-3 h-3 stroke-3" />
                          )}
                        </button>
                      </TableCell>
                      <TableCell
                        className={`text-xs sticky left-10 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] ${
                          isSelected
                            ? 'bg-amber-50/95 dark:bg-amber-950/95'
                            : 'bg-white dark:bg-zinc-950'
                        }`}
                      >
                        <span className="font-bold font-mono text-foreground block">
                          {fee.spj?.spjNo || 'SPJ'}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono block">
                          🚌 {fee.spj?.vehicle?.plateNumber || 'Armada'} (
                          {fee.spj?.vehicle?.nickname ||
                            fee.spj?.vehicle?.bodyModel ||
                            'Bus'}
                          )
                        </span>
                        {(fee.journal?.journalNo || fee.journalId) && (
                          <Badge
                            variant="outline"
                            className="font-mono text-[9px] mt-1 py-0 px-1 border-blue-300 text-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:text-blue-300 flex items-center gap-1 w-fit"
                          >
                            <span>📖</span>{' '}
                            {fee.journal?.journalNo || 'Akrual GL'}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {fee.spj?.issuedAt
                          ? new Date(fee.spj.issuedAt).toLocaleDateString(
                              'id-ID',
                              { timeZone: 'Asia/Jakarta' },
                            )
                          : '-'}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-semibold text-foreground">
                          {fee.origin} ➔ {fee.destination}
                        </div>
                        {fee.spjLeg && (
                          <div className="text-[11px] text-muted-foreground">
                            Leg: {fee.spjLeg.origin} ➔ {fee.spjLeg.destination}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {kor ? (
                          <div>
                            <div className="font-bold text-foreground flex items-center gap-1.5">
                              <span className="text-amber-600 font-mono">
                                [{kor.code}]
                              </span>{' '}
                              {kor.name}
                            </div>
                            {kor.organizationName && (
                              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-blue-500" />
                                {kor.organizationName}
                              </div>
                            )}
                            <a
                              href={`https://wa.me/${kor.phone.replace(/^0/, '62').replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 font-semibold mt-0.5"
                            >
                              <Phone className="w-3 h-3" />
                              {kor.phone}
                              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                            </a>
                          </div>
                        ) : fee.coordinatorUser ? (
                          <div className="font-semibold text-foreground">
                            👤 {fee.coordinatorUser.name}
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic text-[11px]">
                            Koordinator Umum
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {kor ? (
                          <div className="p-2 rounded-lg bg-amber-500/5 border border-amber-500/20 inline-block">
                            <div className="flex items-center gap-1.5 font-bold text-xs text-amber-700 dark:text-amber-300">
                              <Landmark className="w-3.5 h-3.5" />
                              <span>{kor.bankName}</span>
                              <span className="font-mono tracking-wider text-foreground">
                                {kor.bankAccountNumber}
                              </span>
                            </div>
                            <div className="text-[11px] text-muted-foreground font-semibold mt-0.5">
                              A.N. {kor.bankAccountHolder}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic text-[11px]">
                            -
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {(() => {
                          const legDeclarations = (
                            fee.spj?.revenueDeclarations || []
                          ).filter((r: SpjRevenueDeclaration) => {
                            if (r.spjLegId) return r.spjLegId === fee.spjLegId;
                            return (
                              !fee.spjLegId ||
                              fee.spj?.legs?.[0]?.id === fee.spjLegId
                            );
                          });
                          const cashTickets = legDeclarations
                            .filter(
                              (r: SpjRevenueDeclaration) =>
                                r.settlementType === 'CASH_TO_CREW' ||
                                r.declarationType === 'TICKET_CASH',
                            )
                            .reduce(
                              (sum: number, r: SpjRevenueDeclaration) =>
                                sum + (Number(r.ticketCount) || 0),
                              0,
                            );
                          const bankTickets = legDeclarations
                            .filter(
                              (r: SpjRevenueDeclaration) =>
                                r.settlementType === 'BANK_TRANSFER' ||
                                (r.declarationType === 'TICKET_AGENT' &&
                                  r.settlementType !== 'CASH_TO_CREW'),
                            )
                            .reduce(
                              (sum: number, r: SpjRevenueDeclaration) =>
                                sum + (Number(r.ticketCount) || 0),
                              0,
                            );
                          const agentName = legDeclarations.find(
                            (r: SpjRevenueDeclaration) =>
                              r.settlementType === 'BANK_TRANSFER' &&
                              r.agent?.name,
                          )?.agent?.name;

                          return (
                            <div className="space-y-1 text-center">
                              <div className="font-mono font-bold text-foreground text-sm">
                                {fee.ticketCount} Pax
                              </div>
                              <div className="text-[10px] text-muted-foreground font-mono">
                                {fee.ticketCount} × {formatRupiah(fee.feePerPax)}
                              </div>
                              <div className="flex flex-wrap items-center justify-center gap-1 max-w-[200px] mx-auto">
                                {cashTickets > 0 && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] py-0 px-1.5 font-medium border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                  >
                                    💵 {cashTickets} Tunai
                                  </Badge>
                                )}
                                {bankTickets > 0 && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] py-0 px-1.5 font-medium border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400"
                                    title={agentName || 'Transfer Bank'}
                                  >
                                    🏦 {bankTickets} Bank{' '}
                                    {agentName ? `(${agentName.split(' ')[0]})` : ''}
                                  </Badge>
                                )}
                                {cashTickets === 0 &&
                                  bankTickets === 0 &&
                                  fee.notes && (
                                    <span className="text-[10px] text-muted-foreground font-mono">
                                      {fee.notes.includes('(')
                                        ? fee.notes
                                            .split('|')[0]
                                            .replace('Dasar Hitung: ', '')
                                        : `${fee.ticketCount} Tiket`}
                                    </span>
                                  )}
                              </div>
                            </div>
                          );
                        })()}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-right text-muted-foreground">
                        {formatRupiah(fee.feePerPax)}
                      </TableCell>
                      <TableCell className="text-xs font-mono font-bold text-right text-amber-700 dark:text-amber-300">
                        <div className="text-sm">
                          {formatRupiah(fee.totalFee)}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-normal">
                          {fee.ticketCount} pax × {formatRupiah(fee.feePerPax)}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className="text-[10px] border-amber-400 text-amber-700 dark:text-amber-300 bg-amber-50/50 font-medium"
                        >
                          Belum Ditransfer
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Sticky Bottom Bar Pilihan Gelondongan */}
      {selectedFeeIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-4xl z-40 bg-background/95 backdrop-blur-md border border-amber-500/50 rounded-2xl shadow-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <Coins className="w-5 h-5" />
            </span>
            <div>
              <div className="text-xs font-bold text-foreground flex items-center gap-2">
                <span>Terpilih {selectedFeeIds.length} SPJ</span>
                <span className="text-muted-foreground">
                  ({selectedTotalTickets} Pax Tiket)
                </span>
                {targetCoordinator && (
                  <Badge
                    variant="outline"
                    className="text-[10px] font-semibold border-amber-400 text-amber-700 dark:text-amber-300"
                  >
                    Penerima: {targetCoordinator.name}
                  </Badge>
                )}
              </div>
              <div className="text-sm font-mono font-extrabold text-amber-600 dark:text-amber-400">
                Total Transfer Gelondongan: {formatRupiah(selectedTotalAmount)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={onClearSelection}
              className="h-8 text-xs font-medium border-slate-300 dark:border-zinc-700"
            >
              Batal
            </Button>
            <Button
              size="sm"
              onClick={onOpenBatchModal}
              className="h-8 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Bayar Gelondongan (Bulk Transfer)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
