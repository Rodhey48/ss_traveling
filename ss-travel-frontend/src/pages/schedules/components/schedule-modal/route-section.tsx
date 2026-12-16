import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Route, TripServiceType } from '@/types';
import { Route as RouteIcon } from 'lucide-react';
import React from 'react';

interface RouteSectionProps {
  serviceType: TripServiceType;
  routeId: string;
  onRouteChange: (routeId: string) => void;
  routes: Route[];
  selectedRoute?: Route;
  origin: string;
  setOrigin: (o: string) => void;
  destination: string;
  setDestination: (d: string) => void;
  isLocked: boolean;
  loading: boolean;
}

export const RouteSection: React.FC<RouteSectionProps> = ({
  serviceType,
  routeId,
  onRouteChange,
  routes,
  selectedRoute,
  origin,
  setOrigin,
  destination,
  setDestination,
  isLocked,
  loading,
}) => {
  const isAkap = serviceType === 'AKAP';

  return (
    <div className="p-4 rounded-xl border bg-muted/30 space-y-3.5">
      {/* Header Blok 2: Trayek & Rute Perjalanan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
            <RouteIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">
                2. {isAkap ? 'Master Trayek & Rute AKAP' : 'Rute Perjalanan Wisata'}
              </h4>
              <Badge
                variant="outline"
                className={`text-[10px] h-4.5 px-1.5 font-medium ${
                  isAkap
                    ? 'bg-sky-50/50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800'
                    : 'bg-muted/50 text-muted-foreground border-border'
                }`}
              >
                {isAkap ? 'AKAP (Wajib Trayek Resmi)' : 'Rute Bebas & Fleksibel'}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {isAkap
                ? 'Pilih master trayek resmi AKAP untuk integrasi otomatis ke tarif tiket dinamis dan fee korlap.'
                : 'Tentukan titik kota asal penjemputan dan kota/wilayah destinasi tujuan wisata rombongan.'}
            </p>
          </div>
        </div>

        {isAkap && routeId && !isLocked && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onRouteChange('CUSTOM')}
            disabled={isLocked || loading}
            className="h-7 text-[11px] text-muted-foreground hover:text-foreground self-end sm:self-auto shrink-0"
          >
            Reset ke Input Bebas
          </Button>
        )}
      </div>

      {/* Select Option Trayek: Hanya untuk layanan AKAP */}
      {isAkap && (
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Pilih Master Trayek Resmi AKAP *</Label>
              {!routeId && (
                <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 animate-pulse">
                  * Wajib dipilih untuk dinas AKAP
                </span>
              )}
            </div>
            <Select
              value={routeId || 'NONE'}
              onValueChange={(val) => onRouteChange(val === 'NONE' ? '' : val)}
              disabled={isLocked || loading}
            >
              <SelectTrigger
                className={`mt-1.5 h-10 text-xs bg-background ${
                  !routeId
                    ? 'border-rose-400 text-rose-800 dark:text-rose-300 focus-visible:ring-rose-400'
                    : ''
                }`}
              >
                <SelectValue placeholder="-- Pilih Master Trayek Resmi AKAP --" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE" className="italic text-muted-foreground">
                  -- Belum Dipilih (Wajib Dipilih) --
                </SelectItem>
                {routes
                  .filter((r) => r.serviceType === 'AKAP')
                  .map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400 font-mono mr-2">
                        [{r.code}]
                      </span>
                      <span className="font-semibold">{r.name}</span>
                      {r.via && (
                        <span className="text-muted-foreground text-[11px] ml-2 font-normal">
                          (Via: {r.via})
                        </span>
                      )}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Detail Banner Trayek Terpilih */}
          {selectedRoute && (
            <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/80 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 font-bold text-indigo-950 dark:text-indigo-200">
                  <Badge
                    variant="outline"
                    className="bg-indigo-100 text-indigo-800 border-indigo-300 font-mono text-[10px]"
                  >
                    {selectedRoute.code}
                  </Badge>
                  <span>{selectedRoute.name}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-indigo-700 dark:text-indigo-300 font-medium">
                  {selectedRoute.distanceKm && (
                    <span>Jarak: ±{selectedRoute.distanceKm} km</span>
                  )}
                  {selectedRoute.estimatedHours && (
                    <span>• Estimasi: ±{selectedRoute.estimatedHours} jam</span>
                  )}
                </div>
              </div>
              {selectedRoute.via && (
                <p className="text-[11px] text-muted-foreground">
                  Lintasan / Jalur Singgah:{' '}
                  <span className="text-foreground font-semibold">
                    {selectedRoute.via}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Rute & Tujuan Asal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div>
          <Label className="text-xs font-semibold">Kota Asal (Origin) *</Label>
          <Input
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder={isAkap ? 'Contoh: Pool Ciputat / Jakarta' : 'Contoh: Pool Ciputat / Tangerang'}
            className="mt-1.5 h-10 text-xs"
            required
            disabled={isLocked || loading}
          />
        </div>
        <div>
          <Label className="text-xs font-semibold">
            {isAkap ? 'Kota Tujuan (Destination) *' : 'Destinasi / Wilayah Wisata *'}
          </Label>
          <Input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder={isAkap ? 'Contoh: Terminal Giwangan Yogyakarta' : 'Contoh: Yogyakarta & Jawa Tengah (Pantai Indrayanti, Malioboro)'}
            className="mt-1.5 h-10 text-xs"
            required
            disabled={isLocked || loading}
          />
        </div>
      </div>
    </div>
  );
};
