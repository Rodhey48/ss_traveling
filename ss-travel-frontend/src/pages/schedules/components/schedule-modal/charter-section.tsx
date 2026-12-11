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
import type { Customer, TripServiceType } from '@/types';
import { Sparkles, UserPlus } from 'lucide-react';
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
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold text-foreground">
              Integrasi CRM Pelanggan Penyewa Wisata (B2B)
            </span>
            <p className="text-[11px] text-muted-foreground">
              Pilih pelanggan terdaftar untuk melengkapi profil penyewa dan nilai
              sewa secara otomatis.
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800"
        >
          Paket Wisata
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
          <div className="h-5 flex items-center">
            <Label className="text-xs font-semibold">
              Total Nilai Kontrak Sewa (Rp) *
            </Label>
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
              className="pl-9 h-10 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 truncate">
            {totalPackagePrice > 0 ? (
              <>
                Terformat:{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">
                  Rp {totalPackagePrice.toLocaleString('id-ID')},00
                </strong>
              </>
            ) : (
              'Masukkan nominal angka tanpa titik'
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
