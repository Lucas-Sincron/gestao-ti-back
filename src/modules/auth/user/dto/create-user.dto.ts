import { IsEmail, IsString, MinLength, IsOptional, IsArray, ArrayUnique } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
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

    // opcional: ja associar roles no momento da criacao
    @ApiProperty({ example: [1, 2], required: false, type: [Number] })
    @IsOptional()
    @IsArray()
    @ArrayUnique()
    roles?: number[];
}
