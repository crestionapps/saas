import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import {
  AdaptationType,
  AdaptationLocation,
  PaymentMethod,
  Financeira,
  PriceType,
} from '../adaptation.entity';

export class CreateAdaptationDto {
  @IsEnum(AdaptationType)
  type: AdaptationType;

  @IsOptional()
  @IsDateString()
  sfiDate?: string;

  @IsOptional()
  @IsDateString()
  orderDate?: string;

  @IsOptional()
  @IsDateString()
  fittingDate?: string;

  @IsString()
  clientId: string;

  @IsString()
  clientName: string;

  @IsEnum(AdaptationLocation)
  location: AdaptationLocation;

  @IsOptional()
  @IsString()
  storeName?: string;

  @IsNumber()
  @Min(1)
  productId: number;

  @IsOptional()
  @IsEnum(PriceType)
  priceType?: PriceType;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @IsOptional()
  @IsEnum(Financeira)
  financeira?: Financeira;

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
  @IsBoolean()
  financed?: boolean;

  @IsOptional()
  @IsBoolean()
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
  @IsBoolean()
  completed?: boolean;

  @IsOptional()
  @IsDateString()
  completionDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
