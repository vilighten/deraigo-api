import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsUUID,
  ValidateNested,
} from 'class-validator';

class InspectedItemDto {
  @ApiProperty()
  @IsUUID()
  returnItemId!: string;

  @ApiProperty({
    description:
      'true = item is sellable and stock was/should be put back; false = ' +
      'damaged/unsellable, discarded instead',
  })
  @IsBoolean()
  restocked!: boolean;
}

export class InspectReturnRequestDto {
  @ApiProperty({ type: [InspectedItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => InspectedItemDto)
  items!: InspectedItemDto[];
}
