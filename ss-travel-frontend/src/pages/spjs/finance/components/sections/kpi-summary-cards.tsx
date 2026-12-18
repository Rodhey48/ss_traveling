import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { SpjUj } from '@/types';
import {
  CircleDollarSign,
  Coins,
  CreditCard,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { formatRupiah } from '../../utils';

interface KpiSummaryCardsProps {
  uj: SpjUj | null;
  expensesCount: number;
  totalRevenuesGross: number;
  revenuesCount: number;
  totalCrewComp: number;
  crewPaymentsCount: number;
}

export default function KpiSummaryCards({
  uj,
  expensesCount,
  totalRevenuesGross,
  revenuesCount,
  totalCrewComp,
  crewPaymentsCount,
}: KpiSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 w-full">
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-emerald-600">
        <CardHeader className="p-4 pb-1">
          <CardDescription className="text-xs font-medium">Total UJ Dicairkan</CardDescription>
          <CardTitle className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
            <span>{formatRupiah(uj?.totalDisbursed)}</span>
            <CircleDollarSign className="w-4 h-4 opacity-40 text-emerald-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">{uj?.disbursements?.length || 0} kali pencairan kasir</p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-amber-600">
        <CardHeader className="p-4 pb-1">
          <CardDescription className="text-xs font-medium">Terpakai di Jalan</CardDescription>
          <CardTitle className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 flex items-center justify-between">
            <span>{formatRupiah(uj?.totalSpent)}</span>
            <TrendingDown className="w-4 h-4 opacity-40 text-amber-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">{expensesCount} nota BBM &amp; tol</p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-blue-600">
        <CardHeader className="p-4 pb-1">
          <CardDescription className="text-xs font-medium">Sisa Saldo UJ Kru</CardDescription>
          <CardTitle className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 flex items-center justify-between">
            <span>{formatRupiah(uj?.balance)}</span>
            <Wallet className="w-4 h-4 opacity-40 text-blue-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">
            {Number(uj?.totalReturned || 0) > 0 ? (
              <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                Pengembalian fisik {formatRupiah(uj?.totalReturned)}
              </span>
            ) : (
              'Wajib kembali ke kasir'
            )}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-indigo-600">
        <CardHeader className="p-4 pb-1">
          <CardDescription className="text-xs font-medium">Bruto Tiket &amp; Kargo</CardDescription>
          <CardTitle className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
            <span>{formatRupiah(totalRevenuesGross)}</span>
            <Coins className="w-4 h-4 opacity-40 text-indigo-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">{revenuesCount} transaksi deklarasi</p>
        </CardContent>
      </Card>

      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs border-l-4 border-l-purple-600 col-span-2 md:col-span-1">
        <CardHeader className="p-4 pb-1">
          <CardDescription className="text-xs font-medium">Hak Kompensasi Kru</CardDescription>
          <CardTitle className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400 flex items-center justify-between">
            <span>{formatRupiah(totalCrewComp)}</span>
            <CreditCard className="w-4 h-4 opacity-40 text-purple-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <p className="text-[11px] text-muted-foreground">{crewPaymentsCount} baris hak kru</p>
        </CardContent>
      </Card>
    </div>
  );
}
