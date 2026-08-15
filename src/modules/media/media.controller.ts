import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../core/rbac/decorators/roles.decorator';
import { CurrentUser } from '../../core/auth/decorators/current-user.decorator';
import { MediaService } from './media.service';

@ApiTags('Media')
@ApiBearerAuth('access-token')
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller({ path: 'media', version: '1' })
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB cap
    }),
  )
  upload(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('sub') userId: string,
    @Query('folder') folder?: string,
  ) {
    return this.mediaService.upload(
      userId,
      file.buffer,
      file.originalname,
      file.mimetype,
      folder ?? 'deraigo/general',
    );
  }

  @Get()
  findAll(@Query('folder') folder?: string) {
    return this.mediaService.findAll(folder);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.mediaService.remove(id);
  }
}
