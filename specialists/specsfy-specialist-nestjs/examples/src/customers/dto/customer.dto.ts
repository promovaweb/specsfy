import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCustomerDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  email!: string;
}

export class CustomerResponseDto {
  id!: string;
  name!: string;
  email!: string;
}
