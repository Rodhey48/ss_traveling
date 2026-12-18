import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Storage } from '@google-cloud/storage';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';
import {
  UploadedFileResult,
  UploadOptions,
} from '../interfaces/storage.interface';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private storage!: Storage;
  private driver: 'gcs' | 'local' = 'gcs';
  private bucketName!: string;
  private publicUrlPrefix!: string;
  private localUploadDir!: string;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.driver =
      (this.configService.get<string>('STORAGE_DRIVER')?.toLowerCase() as
        | 'gcs'
        | 'local') || 'gcs';

    this.bucketName =
      this.configService.get<string>('GCS_BUCKET_NAME') ||
      'ss-travel-media-bucket';

    const customPrefix = this.configService.get<string>(
      'GCS_PUBLIC_URL_PREFIX',
    );
    this.publicUrlPrefix =
      customPrefix || `https://storage.googleapis.com/${this.bucketName}`;

    this.localUploadDir = path.resolve(
      process.cwd(),
      this.configService.get<string>('LOCAL_UPLOAD_DIR') || './uploads',
    );

    if (this.driver === 'gcs') {
      this.initGoogleCloudStorage();
    } else {
      this.initLocalStorage();
    }
  }

  private initGoogleCloudStorage() {
    try {
      const projectId =
        this.configService.get<string>('GCP_PROJECT_ID') || 'ss-travel-project';
      const keyFilePath = this.configService.get<string>('GCS_KEY_FILE_PATH');
      const base64Credentials = this.configService.get<string>(
        'GCS_CREDENTIALS_BASE64',
      );

      let credentials: any = undefined;

      if (base64Credentials) {
        try {
          const decoded = Buffer.from(base64Credentials, 'base64').toString(
            'utf-8',
          );
          credentials = JSON.parse(decoded);
          this.logger.log(
            'Google Cloud Storage initialized via base64 credentials',
          );
        } catch (err: any) {
          this.logger.error(
            `Gagal mem-parse GCS_CREDENTIALS_BASE64: ${err.message}`,
          );
        }
      } else if (keyFilePath) {
        const resolvedPath = path.isAbsolute(keyFilePath)
          ? keyFilePath
          : path.resolve(process.cwd(), keyFilePath);

        if (fs.existsSync(resolvedPath)) {
          const fileContent = fs.readFileSync(resolvedPath, 'utf-8');
          credentials = JSON.parse(fileContent);
          this.logger.log(
            `Google Cloud Storage initialized via key file: ${resolvedPath}`,
          );
        } else {
          this.logger.warn(
            `GCS Key file tidak ditemukan di: ${resolvedPath}. Beralih ke Application Default Credentials (ADC).`,
          );
        }
      }

      const storageOptions: any = {
        projectId,
      };

      if (credentials) {
        storageOptions.credentials = credentials;
      }

      this.storage = new Storage(storageOptions);
      this.logger.log(
        `StorageService siap menggunakan driver GCS (Bucket: ${this.bucketName})`,
      );
    } catch (err: any) {
      this.logger.error(
        `Gagal inisialisasi GCS. Mengalihkan fallback ke Local Storage: ${err.message}`,
      );
      this.driver = 'local';
      this.initLocalStorage();
    }
  }

  private initLocalStorage() {
    if (!fs.existsSync(this.localUploadDir)) {
      fs.mkdirSync(this.localUploadDir, { recursive: true });
    }
    this.logger.log(
      `StorageService siap menggunakan driver Local (Dir: ${this.localUploadDir})`,
    );
  }

  /**
   * Mengunggah file tunggal ke cloud storage atau local storage
   */
  async uploadFile(
    file: Express.Multer.File,
    options?: UploadOptions,
  ): Promise<UploadedFileResult> {
    if (!file || !file.buffer) {
      throw new BadRequestException(
        'File tidak ditemukan atau konten file kosong',
      );
    }

    // Validasi ukuran file (default max 10MB)
    const maxBytes = options?.maxSizeBytes ?? 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      const maxMb = Math.round(maxBytes / (1024 * 1024));
      throw new BadRequestException(
        `Ukuran file melebihi batas maksimal (${maxMb} MB)`,
      );
    }

    // Validasi tipe MIME jika ditentukan
    if (
      options?.allowedMimeTypes &&
      options.allowedMimeTypes.length > 0 &&
      !options.allowedMimeTypes.includes(file.mimetype)
    ) {
      throw new BadRequestException(
        `Format file '${file.mimetype}' tidak diizinkan. Tipe yang diterima: ${options.allowedMimeTypes.join(', ')}`,
      );
    }

    // Buat nama file unik yang bersih
    const fileName =
      options?.customFileName || this.generateUniqueFileName(file.originalname);
    const cleanFolder = options?.folder
      ? options.folder.replace(/^\/+|\/+$/g, '')
      : '';
    const key = cleanFolder ? `${cleanFolder}/${fileName}` : fileName;

    if (this.driver === 'gcs') {
      return this.uploadToGcs(file, key);
    } else {
      return this.uploadToLocal(file, key);
    }
  }

  /**
   * Mengunggah banyak file sekaligus
   */
  async uploadMultipleFiles(
    files: Express.Multer.File[],
    options?: UploadOptions,
  ): Promise<UploadedFileResult[]> {
    if (!files || files.length === 0) {
      throw new BadRequestException('Daftar file kosong');
    }

    return Promise.all(files.map((file) => this.uploadFile(file, options)));
  }

  /**
   * Menghapus file berdasarkan key atau URL lengkap
   */
  async deleteFile(fileKeyOrUrl: string): Promise<boolean> {
    if (!fileKeyOrUrl) {
      return false;
    }

    const key = this.extractKeyFromUrl(fileKeyOrUrl);

    if (this.driver === 'gcs') {
      return this.deleteFromGcs(key);
    } else {
      return this.deleteFromLocal(key);
    }
  }

  // --- IMPLEMENTASI INTERNAL GCS ---

  private async uploadToGcs(
    file: Express.Multer.File,
    key: string,
  ): Promise<UploadedFileResult> {
    try {
      const bucket = this.storage.bucket(this.bucketName);
      const blob = bucket.file(key);

      await blob.save(file.buffer, {
        contentType: file.mimetype,
        resumable: false,
        metadata: {
          cacheControl: 'public, max-age=31536000',
        },
      });

      const url = `${this.publicUrlPrefix}/${key}`;

      return {
        url,
        key,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        driver: 'gcs',
      };
    } catch (err: any) {
      this.logger.error(`GCS Upload error [${key}]: ${err.message}`, err.stack);
      throw new InternalServerErrorException(
        `Gagal mengunggah file ke Google Cloud Storage: ${err.message}`,
      );
    }
  }

  private async deleteFromGcs(key: string): Promise<boolean> {
    try {
      const bucket = this.storage.bucket(this.bucketName);
      const blob = bucket.file(key);

      const [exists] = await blob.exists();
      if (!exists) {
        this.logger.warn(`File GCS tidak ditemukan untuk dihapus: ${key}`);
        return false;
      }

      await blob.delete();
      this.logger.log(`File GCS berhasil dihapus: ${key}`);
      return true;
    } catch (err: any) {
      this.logger.error(`GCS Delete error [${key}]: ${err.message}`, err.stack);
      return false;
    }
  }

  // --- IMPLEMENTASI INTERNAL LOCAL ---

  private async uploadToLocal(
    file: Express.Multer.File,
    key: string,
  ): Promise<UploadedFileResult> {
    try {
      const targetPath = path.join(this.localUploadDir, key);
      const parentDir = path.dirname(targetPath);

      if (!fs.existsSync(parentDir)) {
        fs.mkdirSync(parentDir, { recursive: true });
      }

      await fs.promises.writeFile(targetPath, file.buffer);

      const url = `/uploads/${key}`;

      return {
        url,
        key,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        driver: 'local',
      };
    } catch (err: any) {
      this.logger.error(
        `Local Upload error [${key}]: ${err.message}`,
        err.stack,
      );
      throw new InternalServerErrorException(
        `Gagal menyimpan file secara lokal: ${err.message}`,
      );
    }
  }

  private async deleteFromLocal(key: string): Promise<boolean> {
    try {
      const targetPath = path.join(this.localUploadDir, key);
      if (fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
        this.logger.log(`File lokal berhasil dihapus: ${key}`);
        return true;
      }
      return false;
    } catch (err: any) {
      this.logger.error(`Local Delete error [${key}]: ${err.message}`);
      return false;
    }
  }

  // --- UTILITY HELPERS ---

  /**
   * Menghasilkan nama file unik, aman, dan bersih
   */
  generateUniqueFileName(originalName: string): string {
    const rawExt = path.extname(originalName);
    const ext = rawExt.toLowerCase();
    const baseRaw = rawExt
      ? originalName.slice(0, originalName.length - rawExt.length)
      : originalName;

    const cleanBase =
      baseRaw
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .substring(0, 30) || 'file';

    const timestamp = Date.now();
    const shortId = uuidv4().substring(0, 8);

    return `${cleanBase}-${timestamp}-${shortId}${ext}`;
  }

  /**
   * Mengekstrak storage key dari URL lengkap atau key langsung
   */
  extractKeyFromUrl(fileKeyOrUrl: string): string {
    if (!fileKeyOrUrl) return '';

    let cleaned = fileKeyOrUrl.trim();

    // Jika URL GCS standar: https://storage.googleapis.com/{bucketName}/{key}
    const gcsDomainPrefix = `https://storage.googleapis.com/${this.bucketName}/`;
    if (cleaned.startsWith(gcsDomainPrefix)) {
      cleaned = cleaned.substring(gcsDomainPrefix.length);
    } else if (cleaned.startsWith(this.publicUrlPrefix)) {
      cleaned = cleaned
        .substring(this.publicUrlPrefix.length)
        .replace(/^\/+/, '');
    } else if (cleaned.startsWith('/uploads/')) {
      cleaned = cleaned.substring('/uploads/'.length);
    } else if (cleaned.includes('storage.googleapis.com')) {
      // Pola URL GCS umum lainnya
      const parts = cleaned.split(`/${this.bucketName}/`);
      if (parts.length > 1) {
        cleaned = parts[1];
      }
    }

    // Bersihkan query string jika ada (?v=...)
    const queryIdx = cleaned.indexOf('?');
    if (queryIdx !== -1) {
      cleaned = cleaned.substring(0, queryIdx);
    }

    return decodeURIComponent(cleaned).replace(/^\/+/, '');
  }

  /**
   * Getter driver aktif
   */
  getDriver(): 'gcs' | 'local' {
    return this.driver;
  }

  /**
   * Getter nama bucket aktif
   */
  getBucketName(): string {
    return this.bucketName;
  }
}
