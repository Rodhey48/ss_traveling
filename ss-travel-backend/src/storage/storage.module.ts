import { Module } from '@nestjs/common';
import { StorageService } from './services/storage.service';
import { StorageController } from './controllers/storage.controller';
import { JWTService } from '../@services/jwt/jwt.service';

@Module({
  controllers: [StorageController],
  providers: [StorageService, JWTService],
  exports: [StorageService],
})
export class StorageModule {}
