import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { KpiLocation } from '../kpi.entity';

export class CreateKpiDto {
  @IsDateString()
  date: string;

  @IsEnum(KpiLocation)
  location: KpiLocation;

  @IsOptional()
  @IsString()
  storeName?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  nol: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  cnp: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  rit: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  nod: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  sales: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
