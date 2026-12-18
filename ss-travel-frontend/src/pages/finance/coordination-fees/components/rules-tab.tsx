import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { CoordinatorFeeRule } from '@/types';
import { MapPin } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface RulesTabProps {
  rules: CoordinatorFeeRule[];
  onEditRule: (rule: CoordinatorFeeRule) => void;
}

export const RulesTab: React.FC<RulesTabProps> = ({ rules, onEditRule }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {rules.map((r) => {
        const kor = r.coordinator;
        return (
          <Card
            key={r.id}
            className="border border-slate-200/80 dark:border-white/10 shadow-2xs"
          >
            <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30 flex flex-row items-center justify-between">
              <div className="space-y-0.5">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  Rute {r.origin} &rarr; {r.destination}{' '}
                  {r.origin === 'ALL' && r.destination === 'ALL'
                    ? '(Global Fallback)'
                    : ''}
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  {r.route
                    ? `Master Rute: [${r.route.code}] ${r.route.name}`
                    : 'Aturan rute manual'}
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onEditRule(r)}
                className="h-7 text-xs font-medium border-slate-300 dark:border-zinc-700"
              >
                ✏️ Edit Aturan
              </Button>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Tarif per Penumpang:
                </span>
                <span className="font-mono font-bold text-base text-foreground">
                  {formatRupiah(r.feePerPax)} / Pax
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                  Koordinator Lapangan Penerima Transfer:
                </span>
                {kor ? (
                  <div className="text-xs">
                    <div className="font-bold text-foreground">
                      [{kor.code}] {kor.name}{' '}
                      {kor.organizationName ? `(${kor.organizationName})` : ''}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                      🏦 {kor.bankName} - {kor.bankAccountNumber} (A.N.{' '}
                      {kor.bankAccountHolder}) | 📞 {kor.phone}
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground italic">
                    Belum ditetapkan koordinator spesifik
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Masa Berlaku:</span>
                <span className="font-mono text-muted-foreground">
                  {new Date(r.effectiveFrom).toLocaleDateString('id-ID')} s/d
                  Sekarang
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
