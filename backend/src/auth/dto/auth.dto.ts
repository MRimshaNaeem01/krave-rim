import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { Role } from '../../common/utils/roles.enum';

export class RegisterDto {
  @ApiProperty({ example: 'Ali Khan' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: 'ali@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+923001234567' })
  @IsString()
  @Matches(/^[0-9+\-\s]{8,20}$/, { message: 'Phone number must be valid' })
  phone: string;

  @ApiProperty({ example: 'Password@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({
    enum: [Role.CUSTOMER, Role.RESTAURANT, Role.RIDER],
    default: Role.CUSTOMER,
    description: 'Public signup supports customer, restaurant owner, and rider accounts.',
  })
  @IsOptional()
  @IsEnum([Role.CUSTOMER, Role.RESTAURANT, Role.RIDER], {
    message: 'Role must be CUSTOMER, RESTAURANT, or RIDER',
  })
  role?: Role.CUSTOMER | Role.RESTAURANT | Role.RIDER;

  @ApiPropertyOptional({ example: 'Bike', description: 'Rider vehicle type (used when role is RIDER).' })
  @IsOptional()
  @IsString()
  vehicleType?: string;

  @ApiPropertyOptional({ example: 'BNG-1234', description: 'Rider vehicle number (optional).' })
  @IsOptional()
  @IsString()
  vehicleNumber?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'customer@kraverim.local' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Customer@123' })
  @IsString()
  password: string;
}

export class RefreshDto {
  @ApiPropertyOptional({ description: 'Optional refresh token in body (cookie is preferred)' })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'customer@kraverim.local' })
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  token: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  newPassword: string;
}
