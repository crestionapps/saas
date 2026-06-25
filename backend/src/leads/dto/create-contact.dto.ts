import { IsDateString, IsString } from 'class-validator';

export class CreateContactDto {
  @IsDateString()
  date: string;

  @IsString()
  observations: string;
}
