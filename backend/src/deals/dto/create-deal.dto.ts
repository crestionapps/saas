import {
  IsString,
  IsNumber,
  IsOptional,
  IsEnum,
  Min,
} from 'class-validator';
import { DealStage } from '../deal.entity';

export class CreateDealDto {
  @IsString()
  title: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  value: number;

  @IsOptional()
  @IsEnum(DealStage)
  stage?: DealStage;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsNumber()
  clientId: number;

  @IsNumber()
  productId: number;
}
