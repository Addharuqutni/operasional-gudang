import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  NotEquals,
  ValidateNested
} from "class-validator";
import { Type } from "class-transformer";

export class InboundDto {
  @IsUUID()
  skuId!: string;

  @IsUUID()
  locationId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class OutboundLineDto {
  @IsUUID()
  skuId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  sourceLocationCode!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty!: number;
}

export class OutboundDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OutboundLineDto)
  lines!: OutboundLineDto[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class TransferDto {
  @IsUUID()
  skuId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  sourceLocationCode!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  destinationLocationCode!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class AdjustmentRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  skuCode!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  locationCode!: string;

  @Type(() => Number)
  @IsInt()
  @NotEquals(0)
  requestedQty!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}

const TRANSACTION_TYPES = ["INBOUND", "OUTBOUND", "TRANSFER", "ADJUSTMENT", "RECONCILIATION"] as const;

export class InventoryTransactionsQueryDto {
  @IsOptional()
  @IsString()
  @IsIn(TRANSACTION_TYPES)
  type?: string;
}
