import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { FareSeason } from '@/types';
import { Calendar, CheckCircle2, Edit, Plus, Trash2 } from 'lucide-react';
import React from 'react';

interface FareSeasonsTabProps {
  loading: boolean;
  seasons: FareSeason[];
  isCreate: boolean;
  isUpdate: boolean;
  isDelete: boolean;
  onAdd: () => void;
  onEdit: (s: FareSeason) => void;
  onDelete: (s: FareSeason) => void;
}

export const FareSeasonsTab: React.FC<FareSeasonsTabProps> = ({
  loading,
  seasons,
  isCreate,
  isUpdate,
  isDelete,
  onAdd,
  onEdit,
  onDelete,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card
            key={i}
            className="shadow-xs bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md"
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-20 rounded" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-6 w-36 rounded mt-2" />
              <Skeleton className="h-4 w-48 rounded" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-4 w-28 rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (seasons.length === 0) {
    return (
      <Card className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-dashed border-slate-300 dark:border-white/15 p-12 text-center flex flex-col items-center justify-center space-y-2 pt-1">
        <div className="p-3 rounded-full bg-primary/10 text-primary">
          <Calendar className="h-8 w-8 opacity-60" />
        </div>
        <h4 className="text-sm font-semibold text-foreground">
          Belum ada kalender musim tarif
        </h4>
        <p className="text-xs text-muted-foreground max-w-sm">
          Tambahkan kalender musim seperti Tuslah Lebaran atau Libur Sekolah
          untuk penyesuaian tarif musiman.
        </p>
        {isCreate && (
          <Button size="sm" onClick={onAdd} className="text-xs gap-1.5 h-8 mt-1">
            <Plus className="h-3.5 w-3.5" /> Buat Kalender Musim Baru
          </Button>
        )}
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
      {seasons.map((s) => (
        <Card
          key={s.id}
          className="bg-white/80 dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
        >
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <Badge
                variant="outline"
                className="font-mono text-[10px] bg-background"
              >
                {s.code}
              </Badge>
              <Badge
                className={
                  s.isActive
                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 text-[10px]'
                    : 'bg-muted text-muted-foreground text-[10px]'
                }
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current mr-1 inline-block" />
                {s.isActive ? 'Aktif Berlaku' : 'Non-Aktif'}
              </Badge>
            </div>
            <CardTitle className="text-base font-bold mt-2 text-foreground">
              {s.name}
            </CardTitle>
            <CardDescription className="text-xs line-clamp-2">
              {s.description || 'Tidak ada keterangan tambahan.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 space-y-3 pt-2">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-xs space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Tanggal Mulai:
                </span>
                <span className="font-mono font-semibold">
                  {s.startDate ? s.startDate.split('T')[0] : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Tanggal Selesai:
                </span>
                <span className="font-mono font-semibold">
                  {s.endDate ? s.endDate.split('T')[0] : '-'}
                </span>
              </div>
            </div>

            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>Jumlah Matriks Terkait:</span>
              <strong className="text-foreground font-mono">
                {s.matrices?.length || 0} Entri
              </strong>
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-200/60 dark:border-white/10">
              {isUpdate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit(s)}
                  className="h-7 text-xs gap-1"
                  title="Edit Kalender Musim"
                >
                  <Edit className="h-3.5 w-3.5" /> Edit
                </Button>
              )}
              {isDelete && s.code !== 'REGULER' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(s)}
                  className="h-7 text-xs text-destructive hover:bg-destructive/10 gap-1"
                  title="Hapus Musim Tarif"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
