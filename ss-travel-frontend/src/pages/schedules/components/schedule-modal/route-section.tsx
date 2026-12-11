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
  return (
    <div className="p-4 rounded-xl border bg-muted/30 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <RouteIcon className="w-4 h-4" />
          </div>
          <div>
            <Label className="text-xs font-bold text-foreground">
              Master Trayek (Rute Perjalanan){' '}
              {serviceType === 'AKAP' ? '*' : '(Opsional)'}
            </Label>
            <p className="text-[11px] text-muted-foreground">
              {serviceType === 'AKAP'
                ? 'Pilih trayek resmi AKAP untuk integrasi otomatis ke tarif tiket dinamis dan fee korlap.'
                : 'Pilih trayek resmi jika sesuai, atau gunakan opsi Rute Bebas / Kustom.'}
            </p>
          </div>
        </div>
        {routeId && !isLocked && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onRouteChange('CUSTOM')}
            disabled={isLocked || loading}
            className="h-7 text-[11px] text-muted-foreground hover:text-foreground self-end sm:self-auto"
          >
            Reset ke Input Bebas
          </Button>
        )}
      </div>

      <Select
        value={routeId || 'CUSTOM'}
        onValueChange={onRouteChange}
        disabled={isLocked || loading}
      >
        <SelectTrigger className="h-10 text-xs bg-background">
          <SelectValue placeholder="-- Pilih Master Trayek Resmi --" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="CUSTOM">
            <span className="font-medium text-muted-foreground">
              -- Rute Bebas / Kustom (Tanpa Master Trayek) --
            </span>
          </SelectItem>
          {routes
            .filter((r) =>
              serviceType === 'AKAP' ? r.serviceType === 'AKAP' : true,
            )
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

      {/* Rute & Tujuan Asal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div>
          <Label className="text-xs font-semibold">Kota Asal (Origin) *</Label>
          <Input
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Contoh: Jakarta"
            className="mt-1.5 h-10 text-xs"
            required
            disabled={isLocked || loading}
          />
        </div>
        <div>
          <Label className="text-xs font-semibold">
            Kota Tujuan (Destination) *
          </Label>
          <Input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Contoh: Yogyakarta"
            className="mt-1.5 h-10 text-xs"
            required
            disabled={isLocked || loading}
          />
        </div>
      </div>
    </div>
  );
};
