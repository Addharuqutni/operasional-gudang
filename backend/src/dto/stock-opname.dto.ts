import { ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class StockOpnameLineInputDto {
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
  @Min(0)
  countedQty!: number;
}

export class UpsertStockOpnameLinesDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StockOpnameLineInputDto)
  lines?: StockOpnameLineInputDto[];
}
