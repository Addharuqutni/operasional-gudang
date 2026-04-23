/**
 * Tujuan: DTO query pagination generik untuk endpoint list (offset/limit) dengan validasi ketat.
 * Caller: Controller endpoint list seperti approvals dan audit logs.
 * Dependensi: class-validator dan class-transformer (implicit conversion via ValidationPipe).
 * Main Functions: Kelas PaginationQueryDto.
 * Side Effects: Tidak ada.
 */
import { IsInt, IsOptional, Max, Min } from "class-validator";

export class PaginationQueryDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
