import { useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import { UploadCloud, Loader2, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { StorageService, type UploadedFileResponse } from '@/services/storage.service';
import { cn } from '@/lib/utils';

interface ImageUploadDropzoneProps {
  folder?: string;
  multiple?: boolean;
  onUploadSuccess?: (result: UploadedFileResponse) => void;
  onUploadMultipleSuccess?: (results: UploadedFileResponse[]) => void;
  disabled?: boolean;
  maxSizeMb?: number;
  className?: string;
  compact?: boolean;
  label?: string;
  description?: string;
}

export function ImageUploadDropzone({
  folder = 'vehicles',
  multiple = false,
  onUploadSuccess,
  onUploadMultipleSuccess,
  disabled = false,
  maxSizeMb = 10,
  className,
  compact = false,
  label = 'Unggah Foto Armada (Google Cloud Storage)',
  description = 'Drag & drop foto bus di sini, atau klik untuk memilih file dari komputer',
}: ImageUploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled || isUploading) return;

    const files = Array.from(fileList);
    const validImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const maxBytes = maxSizeMb * 1024 * 1024;

    // Validasi
    for (const file of files) {
      if (!validImageTypes.includes(file.type)) {
        toast.error(`Format berkas '${file.name}' tidak didukung. Harap pilih gambar JPG, PNG, atau WebP.`);
        return;
      }
      if (file.size > maxBytes) {
        toast.error(`Ukuran gambar '${file.name}' (${(file.size / (1024 * 1024)).toFixed(1)} MB) melebihi batas maksimal ${maxSizeMb} MB.`);
        return;
      }
    }

    try {
      setIsUploading(true);

      if (multiple && files.length > 1) {
        setUploadProgressText(`Mengunggah ${files.length} foto ke cloud...`);
        const res = await StorageService.uploadMultiple(files, folder);
        if (res.status && res.data) {
          toast.success(`${res.data.length} foto armada berhasil diunggah ke Google Cloud Storage!`);
          if (onUploadMultipleSuccess) {
            onUploadMultipleSuccess(res.data);
          } else if (onUploadSuccess) {
            res.data.forEach((item) => onUploadSuccess(item));
          }
        }
      } else {
        const file = files[0];
        setUploadProgressText(`Mengunggah '${file.name}' ke cloud...`);
        const res = await StorageService.uploadFile(file, folder);
        if (res.status && res.data) {
          toast.success(`Foto '${file.name}' berhasil diunggah ke Google Cloud Storage!`);
          onUploadSuccess?.(res.data);
          if (onUploadMultipleSuccess) {
            onUploadMultipleSuccess([res.data]);
          }
        }
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Gagal mengunggah foto ke cloud storage';
      toast.error(msg);
    } finally {
      setIsUploading(false);
      setUploadProgressText('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!disabled && !isUploading && e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const triggerClick = () => {
    if (!disabled && !isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div
      onClick={triggerClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'relative border-2 border-dashed rounded-xl transition-all duration-200 cursor-pointer select-none text-center',
        compact ? 'p-3' : 'p-5 sm:p-6',
        isDragging
          ? 'border-primary bg-primary/10 shadow-lg scale-[1.01]'
          : 'border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-white/5 hover:border-primary/60 hover:bg-slate-100/80 dark:hover:bg-white/10',
        (disabled || isUploading) && 'opacity-60 cursor-not-allowed pointer-events-none',
        className,
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple={multiple}
        onChange={onFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      <div className="flex flex-col items-center justify-center gap-2">
        {isUploading ? (
          <div className="flex flex-col items-center gap-2 py-2">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
            <p className="text-xs font-semibold text-foreground animate-pulse">
              {uploadProgressText || 'Memproses upload ke Google Cloud Storage...'}
            </p>
            <p className="text-[10px] text-muted-foreground">
              Mohon tunggu hingga penyimpanan bucket selesai...
            </p>
          </div>
        ) : (
          <>
            <div className={cn(
              'rounded-full flex items-center justify-center transition-colors',
              compact ? 'h-9 w-9 bg-primary/10 text-primary' : 'h-12 w-12 bg-primary/10 text-primary',
              isDragging && 'bg-primary text-white scale-110',
            )}>
              {compact ? (
                <ImagePlus className="h-5 w-5" />
              ) : (
                <UploadCloud className="h-6 w-6" />
              )}
            </div>

            <div>
              <p className={cn('font-semibold text-foreground', compact ? 'text-xs' : 'text-sm')}>
                {label}
              </p>
              {!compact && (
                <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
                  {description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
              <span className="px-1.5 py-0.5 rounded-sm bg-muted/60">JPG, PNG, WEBP</span>
              <span>•</span>
              <span>Maksimal {maxSizeMb} MB</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
