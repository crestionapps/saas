import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateDevolucaoDto {
  @IsNumber()
  @Min(1)
  originalAdaptationId: number;

  @IsString()
  clientId: string;

  @IsString()
  clientName: string;

  @IsString()
  location: string;

  @IsOptional()
  @IsString()
  storeName?: string;

  @IsNumber()
  @Min(1)
  productId: number;

  @IsOptional()
  @IsString()
  priceType?: string;

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  financeira?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  installments?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  installmentValue?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  paymentDay?: number;

  @IsOptional()
  financed?: boolean;

  @IsOptional()
  consolidation?: boolean;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  consolidationValue?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  deviceValue?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discount?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  totalValue?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  totalWithConsolidation?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsString()
  motivo: string;
}
