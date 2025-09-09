import { IsEmail, IsString, MinLength, IsOptional, IsArray, ArrayUnique } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
    @ApiProperty({ example: 'user@example.com' })
    @IsEmail()
    email: string;

    @ApiProperty({ example: 'Fulano de Tal' })
    @IsString()
    name: string;

    @ApiProperty({ example: 'senha123', minLength: 6 })
    @IsString()
    @MinLength(6)
    password: string;

    @ApiPropertyOptional({ example: [1], required: false, type: [Number] })
    @IsOptional()
    @IsArray()
    @ArrayUnique()
    roleIds?: number[];
}
