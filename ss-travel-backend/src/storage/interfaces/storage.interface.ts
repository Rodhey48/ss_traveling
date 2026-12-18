export interface UploadOptions {
  /**
   * Sub-folder tujuan di dalam bucket / direktori upload (contoh: 'vehicles', 'receipts', 'avatars')
   */
  folder?: string;

  /**
   * Daftar MIME types yang diizinkan (contoh: ['image/jpeg', 'image/png', 'image/webp'])
   */
  allowedMimeTypes?: string[];

  /**
   * Batas maksimum ukuran file dalam byte (default: 10MB)
   */
  maxSizeBytes?: number;

  /**
   * Nama file kustom opsional. Jika tidak diisi, sistem akan membuat nama unik aman berbasis timestamp & uuid.
   */
  customFileName?: string;
}

export interface UploadedFileResult {
  /**
   * URL publik langsung untuk mengakses file (CDN / Google Cloud Storage URL)
   */
  url: string;

  /**
   * Key / path file di dalam storage (contoh: 'vehicles/1781200000000-abc123.webp')
   */
  key: string;

  /**
   * Nama file asli sebelum diunggah
   */
  originalName: string;

  /**
   * Tipe MIME file (contoh: 'image/webp', 'application/pdf')
   */
  mimeType: string;

  /**
   * Ukuran file dalam byte
   */
  size: number;

  /**
   * Driver storage yang digunakan ('gcs' atau 'local')
   */
  driver: 'gcs' | 'local';
}
