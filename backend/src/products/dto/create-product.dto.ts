import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { DeviceType, PowerSource, BatterySize } from '../product.entity';

export class CreateProductDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  bilateralPrice: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  monoauralPrice: number;

  @IsEnum(DeviceType)
  deviceType: DeviceType;

  @IsEnum(PowerSource)
  powerSource: PowerSource;

  @IsOptional()
  @IsEnum(BatterySize)
  batterySize?: BatterySize;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;
}
