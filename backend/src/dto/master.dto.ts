import { Type } from "class-transformer";
import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  Min
} from "class-validator";
import type { Permission, Role } from "../domain";

const ROLES: Role[] = ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"];
const USER_STATUS = ["ACTIVE", "INACTIVE"] as const;
const LOCATION_STATUS = ["ACTIVE", "HOLD"] as const;
const PERMISSIONS: Permission[] = [
  "dashboard:view",
  "stocks:view",
  "inbound:create",
  "outbound:create",
  "transfer:create",
  "stock_opname:create",
  "stock_opname:review",
  "discrepancy:review",
  "approval:review",
  "audit:view",
  "reports:view",
  "master:product:view",
  "master:variant:view",
  "master:warehouse:view",
  "master:user:view",
  "master:role:view",
  "inventory_transactions:view",
  "history:inbound:view",
  "history:outbound:view",
  "picking:view",
  "sku_lookup:view",
  "rack_assignment:view",
  "adjustment_request:create",
  "profile:view",
  "profile:update"
];

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  category!: string;

  @IsIn(USER_STATUS)
  status!: "ACTIVE" | "INACTIVE";
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  category?: string;

  @IsOptional()
  @IsIn(USER_STATUS)
  status?: "ACTIVE" | "INACTIVE";
}

export class CreateVariantSkuDto {
  @IsUUID()
  productId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  variantName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  size!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  color!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  skuCode!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(24)
  unit?: string;
}

export class UpdateVariantSkuDto {
  @IsOptional()
  @IsUUID()
  productId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  variantName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  size?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  color?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  skuCode?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(24)
  unit?: string;
}

export class CreateWarehouseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name!: string;
}

export class UpdateWarehouseDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name?: string;
}

export class CreateLocationDto {
  @IsUUID()
  warehouseId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  locationCode!: string;

  @IsIn(LOCATION_STATUS)
  status!: "ACTIVE" | "HOLD";

  @Type(() => Number)
  @IsInt()
  @Min(0)
  capacity!: number;
}

export class UpdateLocationDto {
  @IsOptional()
  @IsUUID()
  warehouseId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  locationCode?: string;

  @IsOptional()
  @IsIn(LOCATION_STATUS)
  status?: "ACTIVE" | "HOLD";

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  capacity?: number;
}

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(190)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsIn(ROLES)
  role!: Role;

  @IsIn(USER_STATUS)
  status!: "ACTIVE" | "INACTIVE";
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(190)
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsIn(ROLES)
  role?: Role;

  @IsOptional()
  @IsIn(USER_STATUS)
  status?: "ACTIVE" | "INACTIVE";
}

export class UpdateRolePermissionsDto {
  @IsArray()
  @ArrayUnique()
  @IsIn(PERMISSIONS, { each: true })
  permissions!: Permission[];
}
