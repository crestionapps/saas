import { IsDateString, IsOptional, IsString } from 'class-validator';

export class KpiQueryDto {
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  period?: 'day' | 'week' | 'month';

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  storeName?: string;
}
