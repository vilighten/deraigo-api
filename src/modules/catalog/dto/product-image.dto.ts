import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateProductImageDto {
  @ApiProperty()
  @IsUUID()
  productId!: string;

  @ApiPropertyOptional({
    description: 'Attach this image to a specific variant',
  })
  @IsOptional()
  @IsUUID()
  variantId?: string;

  @ApiProperty()
  @IsString()
  url!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  altText?: string;

  @ApiPropertyOptional({
    default: 0,
    description: 'Omit to auto-append at the end of the current order',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class ReorderItem {
  @ApiProperty()
  @IsUUID()
  id!: string;

  @ApiProperty()
  @IsInt()
  @Min(0)
  sortOrder!: number;
}

export class ReorderProductImagesDto {
  @ApiProperty({ type: [ReorderItem] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReorderItem)
  items!: ReorderItem[];
}
