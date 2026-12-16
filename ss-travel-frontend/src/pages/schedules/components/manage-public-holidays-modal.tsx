import ConfirmDialog from '@/components/shared/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { PublicHolidayService } from '@/services/public-holiday.service';
import type { PublicHoliday, PublicHolidayFormData } from '@/types';
import {
  Calendar,
  Edit,
  Globe,
  Info,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

interface ManagePublicHolidaysModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onHolidaysUpdated?: () => void;
}

export default function ManagePublicHolidaysModal({
  open,
  onOpenChange,
  onHolidaysUpdated,
}: ManagePublicHolidaysModalProps) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Form State (Tambah / Edit Manual)
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<PublicHolidayFormData>({
    holidayDate: '',
    name: '',
    type: 'NATIONAL_HOLIDAY',
    isLeave: false,
    description: '',
    isActive: true,
  });
  const [formSaving, setFormSaving] = useState(false);

  // Confirm Delete Dialog State
  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    holiday: PublicHoliday | null;
  }>({
    open: false,
    holiday: null,
  });
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Load holidays for selected year
  const loadHolidays = async () => {
    setLoading(true);
    try {
      const data = await PublicHolidayService.getPublicHolidays({
        year: selectedYear,
      });
      setHolidays(data);
    } catch {
      toast.error('Gagal memuat master tanggal merah & libur nasional.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadHolidays();
    }
  }, [open, selectedYear]);

  // Handle Sync from External API with strict 5-second timeout safeguard
  const handleSyncFromApi = async () => {
    setSyncLoading(true);
    try {
      const res = await PublicHolidayService.syncPublicHolidays(selectedYear);
      toast.success(res.message, {
        description: `Telah diperbarui ${res.syncedCount} hari libur nasional & cuti bersama.`,
      });
      loadHolidays();
      onHolidaysUpdated?.();
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Gagal menyinkronkan libur nasional. Batas waktu 5 detik terlampaui.';
      toast.error(msg, {
        description: 'Anda tetap dapat menginput hari libur secara manual.',
      });
    } finally {
      setSyncLoading(false);
    }
  };

  // Open Form for Create
  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      holidayDate: `${selectedYear}-01-01`,
      name: '',
      type: 'NATIONAL_HOLIDAY',
      isLeave: false,
      description: '',
      isActive: true,
    });
    setFormOpen(true);
  };

  // Open Form for Edit
  const handleOpenEdit = (h: PublicHoliday) => {
    setEditingId(h.id);
    setFormData({
      holidayDate: h.holidayDate,
      name: h.name,
      type: h.type,
      isLeave: Boolean(h.isLeave),
      description: h.description || '',
      isActive: h.isActive,
    });
    setFormOpen(true);
  };

  // Submit Form (Create / Update)
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.holidayDate || !formData.name.trim()) {
      toast.error('Tanggal libur dan nama hari libur wajib diisi');
      return;
    }

    setFormSaving(true);
    try {
      if (editingId) {
        await PublicHolidayService.updatePublicHoliday(editingId, formData);
        toast.success(`Hari libur '${formData.name}' berhasil diperbarui.`);
      } else {
        await PublicHolidayService.createPublicHoliday(formData);
        toast.success(`Hari libur '${formData.name}' berhasil ditambahkan.`);
      }
      setFormOpen(false);
      loadHolidays();
      onHolidaysUpdated?.();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Gagal menyimpan data hari libur.',
      );
    } finally {
      setFormSaving(false);
    }
  };

  // Handle Delete Confirmation
  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.holiday) return;
    setDeleteLoading(true);
    try {
      await PublicHolidayService.deletePublicHoliday(deleteConfirm.holiday.id);
      toast.success(
        `Hari libur '${deleteConfirm.holiday.name}' berhasil dihapus.`,
      );
      setDeleteConfirm({ open: false, holiday: null });
      loadHolidays();
      onHolidaysUpdated?.();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Gagal menghapus hari libur.',
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  // Filtered Holidays by Search
  const filteredHolidays = useMemo(() => {
    if (!searchQuery.trim()) return holidays;
    const q = searchQuery.toLowerCase();
    return holidays.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.holidayDate.toLowerCase().includes(q) ||
        (h.description && h.description.toLowerCase().includes(q)),
    );
  }, [holidays, searchQuery]);

  const formatHolidayDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto p-5 sm:p-6">
          <DialogHeader className="border-b pb-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-lg font-bold flex items-center gap-2 text-foreground">
                  <Calendar className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  Master Tanggal Merah &amp; Hari Libur Nasional
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Daftar tanggal merah dan cuti bersama resmi untuk penandaan visual otomatis di kalender jadwal dinas bus.
                </DialogDescription>
              </div>

              {/* Selector Tahun */}
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs text-muted-foreground font-semibold">Tahun:</span>
                <Select
                  value={String(selectedYear)}
                  onValueChange={(val) => setSelectedYear(Number(val))}
                >
                  <SelectTrigger className="h-8 text-xs w-24 bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[currentYear - 1, currentYear, currentYear + 1, currentYear + 2].map(
                      (y) => (
                        <SelectItem key={y} value={String(y)} className="text-xs">
                          {y}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </DialogHeader>

          {/* Banner Edukasi & Batas Waktu */}
          <div className="p-3 rounded-lg border border-rose-200/60 bg-rose-50/50 dark:border-rose-900/40 dark:bg-rose-950/20 text-xs space-y-1 text-rose-950 dark:text-rose-200">
            <div className="flex items-center gap-1.5 font-bold">
              <Info className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>Sinkronisasi Otomatis API &amp; Kontrol Penuh Manual:</span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Sistem telah dilengkapi data libur nasional resmi. Anda dapat menarik data terbaru dari server libur nasional via tombol sinkronisasi (opsional, batas tunggu maksimal 5 detik), atau menambahkan hari libur khusus internal PO Bus secara manual.
            </p>
          </div>

          {/* Toolbar Aksi & Filter Pencarian */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama hari libur, cuti bersama, atau tanggal (YYYY-MM-DD)..."
                className="pl-8.5 pr-8 h-8.5 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Tombol Sinkronisasi API (Opsional, Timeout 5s) */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSyncFromApi}
                disabled={syncLoading || loading}
                className="h-8.5 text-xs font-semibold gap-1.5 border-rose-200 hover:bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:hover:bg-rose-950/30 dark:text-rose-300"
                title="Tarik data hari libur resmi dari API eksternal (Maks. 5 detik)"
              >
                {syncLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Menghubungi API (Maks 5s)...
                  </>
                ) : (
                  <>
                    <Globe className="w-3.5 h-3.5" />
                    Sinkronkan API ({selectedYear})
                  </>
                )}
              </Button>

              {/* Tombol Tambah Manual */}
              <Button
                type="button"
                size="sm"
                onClick={handleOpenCreate}
                className="h-8.5 text-xs font-semibold gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Libur Manual
              </Button>
            </div>
          </div>

          {/* Form Input / Edit Manual (Collapsible / In-Place Card) */}
          {formOpen && (
            <form
              onSubmit={handleFormSubmit}
              className="p-4 rounded-xl border border-border/80 bg-muted/40 space-y-3 transition-all"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <div className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                  {editingId ? <Edit className="w-3.5 h-3.5 text-primary" /> : <Plus className="w-3.5 h-3.5 text-rose-600" />}
                  <span>{editingId ? 'Edit Data Hari Libur' : 'Tambah Hari Libur Manual'}</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setFormOpen(false)}
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                {/* 1. Tanggal Libur */}
                <div className="sm:col-span-4 space-y-1">
                  <Label className="text-xs font-semibold">Tanggal Libur *</Label>
                  <DatePicker
                    value={formData.holidayDate}
                    onChange={(val) => setFormData((prev) => ({ ...prev, holidayDate: val }))}
                    placeholder="DD/MM/YYYY"
                    required
                  />
                </div>

                {/* 2. Nama Hari Libur */}
                <div className="sm:col-span-8 space-y-1">
                  <Label className="text-xs font-semibold">Nama Hari Libur / Peringatan *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Contoh: Hari Raya Idul Fitri 1447 H / Libur Gathering PO Bus"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                {/* 3. Kategori Libur */}
                <div className="sm:col-span-4 space-y-1">
                  <Label className="text-xs font-semibold">Kategori Libur</Label>
                  <Select
                    value={formData.type as string}
                    onValueChange={(val) =>
                      setFormData((prev) => ({
                        ...prev,
                        type: val,
                        isLeave: val === 'JOINT_LEAVE',
                      }))
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NATIONAL_HOLIDAY" className="text-xs">
                        Libur Nasional Resmi
                      </SelectItem>
                      <SelectItem value="JOINT_LEAVE" className="text-xs">
                        Cuti Bersama Resmi
                      </SelectItem>
                      <SelectItem value="COMPANY_HOLIDAY" className="text-xs">
                        Libur Khusus Internal PO Bus
                      </SelectItem>
                      <SelectItem value="OTHER" className="text-xs">
                        Lainnya
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 4. Keterangan Opsional */}
                <div className="sm:col-span-8 space-y-1">
                  <Label className="text-xs font-semibold">Keterangan Tambahan (Opsional)</Label>
                  <Input
                    value={formData.description || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Contoh: Operasional armada bus tetap berjalan 100% full service"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setFormOpen(false)}
                  className="h-8 text-xs"
                  disabled={formSaving}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={formSaving}
                  className="h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                >
                  {formSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                      Menyimpan...
                    </>
                  ) : (
                    'Simpan Hari Libur'
                  )}
                </Button>
              </div>
            </form>
          )}

          {/* Tabel Daftar Hari Libur */}
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 text-xs">
                  <TableHead className="w-44 font-bold">Tanggal &amp; Hari</TableHead>
                  <TableHead className="font-bold">Nama Hari Libur</TableHead>
                  <TableHead className="w-36 font-bold">Kategori</TableHead>
                  <TableHead className="w-24 font-bold">Sumber</TableHead>
                  <TableHead className="w-24 text-right font-bold">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs divide-y">
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                        <span>Memuat data hari libur tahun {selectedYear}...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredHolidays.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-muted-foreground space-y-2">
                      <Calendar className="w-8 h-8 opacity-40 mx-auto text-rose-500" />
                      <div>
                        <p className="font-semibold text-foreground text-xs">
                          Belum ada tanggal merah untuk tahun {selectedYear}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Klik tombol <strong>"Sinkronkan API ({selectedYear})"</strong> untuk menarik data SKB 3 Menteri secara otomatis, atau input manual.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredHolidays.map((h) => (
                    <TableRow key={h.id} className="hover:bg-muted/20 transition-colors">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                          <span className="font-bold text-rose-600 dark:text-rose-400 font-mono">
                            {h.holidayDate}
                          </span>
                        </div>
                        <div className="text-[10px] text-muted-foreground pl-3.5">
                          {formatHolidayDate(h.holidayDate).split(',')[0]}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="font-bold text-foreground">{h.name}</div>
                        {h.description && (
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {h.description}
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        {h.isLeave || h.type === 'JOINT_LEAVE' ? (
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1.5 py-0 h-4.5 font-bold bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300"
                          >
                            Cuti Bersama
                          </Badge>
                        ) : h.type === 'COMPANY_HOLIDAY' ? (
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1.5 py-0 h-4.5 font-bold bg-purple-50 text-purple-800 border-purple-300 dark:bg-purple-950/40 dark:text-purple-300"
                          >
                            Libur Internal
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1.5 py-0 h-4.5 font-bold bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            Libur Nasional
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell>
                        <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase">
                          {h.source === 'SYNC' ? 'API Resmi' : 'Manual'}
                        </span>
                      </TableCell>

                      <TableCell className="text-right space-x-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(h)}
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          title="Edit hari libur"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteConfirm({ open: true, holiday: h })}
                          className="h-7 w-7 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          title="Hapus hari libur"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <DialogFooter className="border-t pt-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Total: <strong>{filteredHolidays.length}</strong> hari libur terdata di tahun {selectedYear}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs"
            >
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(open) =>
          setDeleteConfirm((prev) => ({ ...prev, open }))
        }
        title="Hapus Hari Libur"
        description={`Apakah Anda yakin ingin menghapus hari libur '${deleteConfirm.holiday?.name}' (${deleteConfirm.holiday?.holidayDate})? Tanggal ini tidak akan lagi ditandai sebagai tanggal merah di kalender dinas.`}
        variant="danger"
        confirmText="Hapus Libur"
        isLoading={deleteLoading}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}
