import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Building,
  Building2,
  Clock,
  Coins,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
} from 'lucide-react';
import React from 'react';
import { preventEnterSubmit } from '@/lib/utils';

interface CompanyFormData {
  name: string;
  code: string;
  currency: string;
  timezone: string;
  phone: string;
  email: string;
  address: string;
  website: string;
}

interface CompanyProfileTabProps {
  loading: boolean;
  companyForm: CompanyFormData;
  setCompanyForm: React.Dispatch<React.SetStateAction<CompanyFormData>>;
  handleSaveCompany: (e: React.FormEvent) => Promise<void>;
  submitting: boolean;
  isUpdate: boolean;
}

export const CompanyProfileTab: React.FC<CompanyProfileTabProps> = ({
  loading,
  companyForm,
  setCompanyForm,
  handleSaveCompany,
  submitting,
  isUpdate,
}) => {
  return (
    <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs max-w-4xl">
      <CardHeader className="p-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-base font-bold text-foreground">
              Entitas Hukum {companyForm.name || 'PT SS Travelink Official'}
            </CardTitle>
            <CardDescription className="text-xs">
              Informasi dasar legalitas dan profil korporat yang tercetak pada
              kop faktur, invoice AR, dan dokumen SPJ supir.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-4">
        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-9 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-9 w-full" />
              </div>
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveCompany} onKeyDown={preventEnterSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label
                  htmlFor="cName"
                  className="text-xs font-semibold flex items-center gap-1.5"
                >
                  <Building className="h-3.5 w-3.5 text-primary" />
                  Nama Perusahaan Resmi{' '}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cName"
                  value={companyForm.name}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, name: e.target.value })
                  }
                  required
                  className="h-8.5 text-xs font-semibold"
                  disabled={submitting}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cCode" className="text-xs font-semibold">
                  Kode Perusahaan (Company Scope)
                </Label>
                <Input
                  id="cCode"
                  value={companyForm.code}
                  disabled
                  className="bg-muted font-mono font-bold text-xs h-8.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label
                  htmlFor="cPhone"
                  className="text-xs font-semibold flex items-center gap-1.5"
                >
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  Telepon / WhatsApp Kantor
                </Label>
                <Input
                  id="cPhone"
                  placeholder="082299943700"
                  value={companyForm.phone}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, phone: e.target.value })
                  }
                  className="h-8.5 text-xs font-mono"
                  disabled={submitting}
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="cEmail"
                  className="text-xs font-semibold flex items-center gap-1.5"
                >
                  <Mail className="h-3.5 w-3.5 text-blue-600" />
                  Email Resmi Korporat
                </Label>
                <Input
                  id="cEmail"
                  placeholder="info@sstravelink.id"
                  value={companyForm.email}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, email: e.target.value })
                  }
                  className="h-8.5 text-xs"
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="cAddress"
                className="text-xs font-semibold flex items-center gap-1.5"
              >
                <MapPin className="h-3.5 w-3.5 text-rose-500" />
                Alamat Kantor Pusat / Pool Utama
              </Label>
              <Input
                id="cAddress"
                placeholder="Jl Pahlawan Gerbang No 08 Rempoa Ciputat Timur, South Tangerang"
                value={companyForm.address}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, address: e.target.value })
                }
                className="h-8.5 text-xs"
                disabled={submitting}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Coins className="h-3.5 w-3.5 text-amber-500" />
                  Mata Uang Basis
                </Label>
                <Input
                  value={companyForm.currency}
                  disabled
                  className="bg-muted font-bold font-mono text-xs h-8.5"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-indigo-500" />
                  Zona Waktu Sistem
                </Label>
                <Input
                  value={companyForm.timezone}
                  disabled
                  className="bg-muted font-mono text-xs h-8.5"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="cWeb"
                  className="text-xs font-semibold flex items-center gap-1.5"
                >
                  <Globe className="h-3.5 w-3.5 text-teal-600" />
                  Website Resmi
                </Label>
                <Input
                  id="cWeb"
                  placeholder="www.sstravelink.id"
                  value={companyForm.website}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, website: e.target.value })
                  }
                  className="h-8.5 text-xs"
                  disabled={submitting}
                />
              </div>
            </div>

            {isUpdate && (
              <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 flex justify-end">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-8.5 text-xs gap-1.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />{' '}
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" /> Simpan Profil Perusahaan
                    </>
                  )}
                </Button>
              </div>
            )}
          </form>
        )}
      </CardContent>
    </Card>
  );
};
