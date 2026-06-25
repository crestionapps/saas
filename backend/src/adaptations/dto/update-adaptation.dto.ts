import { PartialType } from '@nestjs/mapped-types';
import { CreateAdaptationDto } from './create-adaptation.dto';

export class UpdateAdaptationDto extends PartialType(CreateAdaptationDto) {}
