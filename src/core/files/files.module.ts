import { Module } from '@nestjs/common';
import { FilesService } from './files.service';
import { FilesController } from './files.controller';
import { CloudinaryStorageProvider } from './cloudinary-storage.provider';

@Module({
  controllers: [FilesController],
  providers: [FilesService, CloudinaryStorageProvider],
  exports: [FilesService],
})
export class FilesModule {}
