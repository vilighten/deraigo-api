import { Module } from '@nestjs/common';
import { AttributesController } from './attributes.controller';
import { SizesService, ColorsService } from './attributes.service';
import {
  SizeRepository,
  ColorRepository,
} from './repositories/attribute.repository';

@Module({
  controllers: [AttributesController],
  providers: [SizesService, ColorsService, SizeRepository, ColorRepository],
  exports: [SizesService, ColorsService],
})
export class AttributesModule {}
