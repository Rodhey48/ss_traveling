import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  HttpStatus,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ResponseInterface } from '@interfaces';
import { StorageService } from '../services/storage.service';
import {
  DeleteFileDto,
  UploadFileQueryDto,
} from '../../@dto/storage/storage.dto';

@ApiTags('Storage & Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  @ApiOperation({
    summary: 'Unggah satu file ke Cloud Storage / Local Storage',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Berkas yang ingin diunggah (gambar, PDF, nota, dll.)',
        },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 15 * 1024 * 1024, // 15MB
      },
    }),
  )
  async uploadSingle(
    @UploadedFile() file: Express.Multer.File,
    @Query() query: UploadFileQueryDto,
  ): Promise<ResponseInterface> {
    if (!file) {
      throw new BadRequestException('Berkas file wajib disertakan');
    }

    const result = await this.storageService.uploadFile(file, {
      folder: query.folder || 'general',
    });

    return {
      status: true,
      code: HttpStatus.OK,
      message: 'File berhasil diunggah',
      data: result,
    };
  }

  @Post('upload-multiple')
  @ApiOperation({
    summary: 'Unggah banyak file sekaligus (maksimal 10 berkas)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
          description: 'Daftar berkas yang ingin diunggah (maksimal 10)',
        },
      },
      required: ['files'],
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: {
        fileSize: 15 * 1024 * 1024, // 15MB per file
      },
    }),
  )
  async uploadMultiple(
    @UploadedFiles() files: Express.Multer.File[],
    @Query() query: UploadFileQueryDto,
  ): Promise<ResponseInterface> {
    if (!files || files.length === 0) {
      throw new BadRequestException('Minimal sertakan satu berkas');
    }

    const results = await this.storageService.uploadMultipleFiles(files, {
      folder: query.folder || 'general',
    });

    return {
      status: true,
      code: HttpStatus.OK,
      message: `${results.length} file berhasil diunggah`,
      data: results,
    };
  }

  @Delete()
  @ApiOperation({
    summary: 'Hapus file dari storage berdasarkan key atau URL',
  })
  async deleteFile(@Body() dto: DeleteFileDto): Promise<ResponseInterface> {
    const deleted = await this.storageService.deleteFile(dto.fileKeyOrUrl);

    return {
      status: true,
      code: HttpStatus.OK,
      message: deleted
        ? 'File berhasil dihapus dari storage'
        : 'File tidak ditemukan atau telah dihapus',
      data: { deleted },
    };
  }
}
