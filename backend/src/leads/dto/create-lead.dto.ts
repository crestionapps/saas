import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { LeadLocation } from '../lead.entity';

export class CreateLeadDto {
  @IsString()
  clientId: string;

  @IsString()
  name: string;

  @IsEnum(LeadLocation)
  location: LeadLocation;

  @IsOptional()
  @IsString()
  storeName?: string;

  @IsOptional()
  @IsBoolean()
  everContacted?: boolean;
}
