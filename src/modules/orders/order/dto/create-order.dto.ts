import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  CheckoutType,
  PaymentMethod,
} from '../../../../generated/prisma/client';

/**
 * `size`/`color` are accepted for guest/legacy checkout flows that don't
 * pick a real variant, but are IGNORED whenever `variantId` is provided —
 * the server always resolves size/color from the variant's own snapshot
 * fields, never trusting client-supplied strings for a real variant (a
 * client could otherwise send mismatched size/color for pricing/display
 * confusion, or claim a variant is a different size than it is).
 */
export class OrderItemInputDto {
  @ApiProperty()
  @IsString()
  productId!: string;

  @ApiPropertyOptional({
    description:
      'Variant id, if this product has variants. When provided, stock is ' +
      'checked/decremented against the variant, and size/color snapshot is ' +
      'resolved server-side from the variant — any size/color sent below is ignored.',
  })
  @IsOptional()
  @IsUUID()
  variantId?: string;

  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({ description: 'Ignored if variantId is set' })
  @IsOptional()
  @IsString()
  size?: string;

  @ApiPropertyOptional({ description: 'Ignored if variantId is set' })
  @IsOptional()
  @IsString()
  color?: string;
}

export class CreateOrderDto {
  @ApiProperty({ enum: CheckoutType })
  @IsEnum(CheckoutType)
  checkoutType!: CheckoutType;

  @ApiProperty({ type: [OrderItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];

  @ApiProperty({ example: 'Jane' })
  @IsString()
  customerFirstName!: string;

  @ApiPropertyOptional({ example: 'Doe' })
  @IsOptional()
  @IsString()
  customerLastName?: string;

  @ApiPropertyOptional({ example: 'jane@example.com' })
  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @ApiProperty({ example: '+923001234567' })
  @IsString()
  customerPhone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whatsappNumber?: string;

  @ApiProperty({ example: '123 Main Boulevard, Gulberg III' })
  @IsString()
  customerAddress!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerCity?: string;

  @ApiPropertyOptional({
    description:
      'Province/state id — used to resolve the correct TaxRate (see TaxService ' +
      'resolution order: state-specific → national default → Setting fallback). ' +
      'Omit if unknown; tax falls back to the national/default rate.',
  })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerPostalCode?: string;

  @ApiPropertyOptional({ default: 'Pakistan' })
  @IsOptional()
  @IsString()
  customerCountry?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerNotes?: string;

  @ApiProperty({ enum: PaymentMethod, default: PaymentMethod.COD })
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @ApiPropertyOptional({ description: 'Coupon code to apply' })
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  shipping?: number;

  @ApiPropertyOptional({
    description:
      'Client-generated key (e.g. a UUID generated once when the checkout ' +
      'button is first pressed). If a request with the same key arrives ' +
      'again — a retried click, a flaky network resubmitting the same POST — ' +
      'the ALREADY-CREATED order is returned instead of creating a duplicate ' +
      'or double-charging.',
  })
  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @ApiPropertyOptional({
    default: 'store',
    description: 'Channel key — "store", "insider", "b2b-wholesale", etc.',
  })
  @IsOptional()
  @IsString()
  channelKey?: string;
}
