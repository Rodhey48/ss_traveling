import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { Restaurant } from '@/types';
import { MapPin, UtensilsCrossed } from 'lucide-react';
import React from 'react';
import { formatRupiah } from '../utils';

interface RestaurantsTabProps {
  restaurants: Restaurant[];
}

export const RestaurantsTab: React.FC<RestaurantsTabProps> = ({
  restaurants,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {restaurants.map((rm) => (
        <Card
          key={rm.id}
          className="border border-slate-200/80 dark:border-white/10 shadow-2xs"
        >
          <CardHeader className="p-4 pb-2 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/30">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-amber-600" />
                {rm.name}
              </CardTitle>
              <Badge variant="outline" className="text-[10px] font-mono">
                {rm.code}
              </Badge>
            </div>
            <CardDescription className="text-xs text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {rm.city}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Tarif per Kupon:</span>
              <span className="font-mono font-bold text-sm text-foreground">
                {formatRupiah(rm.ratePerPax)} / Pax
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                Rekening Penerima Transfer:
              </span>
              {rm.bankName ? (
                <div className="font-mono font-semibold text-foreground">
                  🏦 {rm.bankName} - {rm.bankAccountNumber}
                  <div className="text-[11px] text-muted-foreground font-sans">
                    A.N. {rm.bankAccountName || rm.name}
                  </div>
                </div>
              ) : (
                <span className="text-muted-foreground italic text-[11px]">
                  Belum diset rekening bank
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs pt-1 border-t border-border/40">
              <span className="text-muted-foreground">Kontak PIC:</span>
              <span className="font-semibold text-foreground">
                {rm.contactPerson || '-'} {rm.phone ? `(${rm.phone})` : ''}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
