import { IsIn, IsOptional, MinLength } from 'class-validator';

export class UpdateUserRoleDto {
  @IsOptional()
  @IsIn(['admin', 'user'])
  role?: string;

  @IsOptional()
  name?: string;

  @IsOptional()
  email?: string;

  @IsOptional()
  @MinLength(6)
  password?: string;
}
