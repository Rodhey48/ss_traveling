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
import { cn } from '@/lib/utils';
import type { Customer, TripServiceType } from '@/types';
import { AlertCircle, Sparkles, UserPlus } from 'lucide-react';
import React from 'react';

interface CharterSectionProps {
  serviceType: TripServiceType;
  customers: Customer[];
  customerId: string;
  onCustomerChange: (cId: string) => void;
  onOpenQuickCustomer: () => void;
  totalPackagePrice: number;
  onPriceChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  picName: string;
  setPicName: (name: string) => void;
  picPhone: string;
  setPicPhone: (phone: string) => void;
  pickupNotes: string;
  setPickupNotes: (notes: string) => void;
  isLocked: boolean;
  loading: boolean;
}

export const CharterSection: React.FC<CharterSectionProps> = ({
  serviceType,
  customers,
  customerId,
  onCustomerChange,
  onOpenQuickCustomer,
  totalPackagePrice,
  onPriceChange,
  picName,
  setPicName,
  picPhone,
  setPicPhone,
  pickupNotes,
  setPickupNotes,
  isLocked,
  loading,
}) => {
  if (serviceType !== 'WISATA') return null;

  return (
    <div className="p-4 rounded-xl border bg-muted/30 space-y-4">
      {/* Header Blok 3: Kontrak Carter & Pemesan Wisata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">
                3. Kontrak Carter &amp; Data Pemesan Wisata
              </h4>
              <Badge
                variant="outline"
                className="text-[10px] h-4.5 px-1.5 font-medium bg-amber-50/50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
              >
                B2B CRM &amp; Sewa
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Pilih data penyewa terdaftar di CRM, tentukan nilai kontrak sewa, kontak PIC rombongan, dan titik penjemputan.
            </p>
          </div>
        </div>

        <Badge
          variant="outline"
          className="bg-amber-50/80 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 self-start sm:self-auto shrink-0 font-medium text-[11px]"
        >
          Khusus Wisata / Charter
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div>
          <div className="h-5 flex items-center justify-between">
            <Label className="text-xs font-semibold">
              Pelanggan Terdaftar (Leads CRM)
            </Label>
            {!isLocked && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onOpenQuickCustomer}
                disabled={isLocked || loading}
                className="h-5 px-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
              >
                <UserPlus className="w-3 h-3 mr-1" /> + Klien Baru
              </Button>
            )}
          </div>
          <Select
            value={customerId}
            onValueChange={onCustomerChange}
            disabled={isLocked || loading}
          >
            <SelectTrigger className="mt-1.5 h-10 text-xs">
              <SelectValue placeholder="Pilih Instansi / Klien..." />
            </SelectTrigger>
            <SelectContent>
              {customers.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.institutionName || c.picName} ({c.code} - {c.customerTier})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] text-muted-foreground mt-1">
            Klien terdaftar pada master database CRM
          </p>
        </div>

            <div>
              <div className="h-5 flex items-center justify-between">
                <Label className="text-xs font-semibold">
                  Total Nilai Kontrak Sewa (Rp) *
                </Label>
                {(!totalPackagePrice || totalPackagePrice <= 0) && (
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 animate-pulse">
                    <AlertCircle className="w-3 h-3" /> Wajib diisi (&gt; Rp 0)
                  </span>
                )}
              </div>
          <div className="relative mt-1.5">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground pointer-events-none">
              Rp
            </span>
            <Input
              type="text"
              inputMode="numeric"
              value={
                totalPackagePrice > 0
                  ? totalPackagePrice.toLocaleString('id-ID')
                  : ''
              }
              onChange={onPriceChange}
              placeholder="0"
              disabled={isLocked || loading}
              className={cn(
                'pl-9 h-10 text-xs font-semibold transition-colors',
                !totalPackagePrice || totalPackagePrice <= 0
                  ? 'border-rose-400 focus-visible:ring-rose-400 text-rose-700 bg-rose-50/20 dark:bg-rose-950/20 dark:text-rose-300'
                  : 'text-emerald-700 dark:text-emerald-400',
              )}
            />
          </div>
          <p className="text-[11px] mt-1 truncate">
            {totalPackagePrice > 0 ? (
              <span className="text-muted-foreground">
                Terformat:{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">
                  Rp {totalPackagePrice.toLocaleString('id-ID')},00
                </strong>
              </span>
            ) : (
              <span className="text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1">
                ⚠️ Nilai kontrak sewa wajib ditentukan (&gt; Rp 0) sebelum simpan/konfirmasi.
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label className="text-xs font-semibold">
            Nama PIC / Panitia Rombongan
          </Label>
          <Input
            value={picName}
            onChange={(e) => setPicName(e.target.value)}
            placeholder="Contoh: Pak Hendra / Ibu Maya"
            disabled={isLocked || loading}
            className="mt-1.5 h-10 text-xs"
          />
        </div>
        <div>
          <Label className="text-xs font-semibold">
            Kontak Telepon / WhatsApp PIC
          </Label>
          <Input
            value={picPhone}
            onChange={(e) => setPicPhone(e.target.value)}
            placeholder="Contoh: 081234567890"
            disabled={isLocked || loading}
            className="mt-1.5 h-10 text-xs"
          />
        </div>
      </div>

      <div>
        <Label className="text-xs font-semibold">
          Alamat Titik Kumpul / Catatan Penjemputan
        </Label>
        <Input
          value={pickupNotes}
          onChange={(e) => setPickupNotes(e.target.value)}
          placeholder="Contoh: Depan Lobi Kantor Pusat Jl. Sudirman jam 06:00 WIB"
          disabled={isLocked || loading}
          className="mt-1.5 h-10 text-xs"
        />
      </div>
    </div>
  );
};
