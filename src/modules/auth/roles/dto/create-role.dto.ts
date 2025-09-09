import { IsString, IsOptional, IsArray, ArrayUnique } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoleDto {
    @ApiProperty({ example: 'admin' })
    @IsString()
    name: string;

    @ApiPropertyOptional({ example: 'Role with all access', required: false })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ example: [1, 2], required: false, type: [Number] })
    @IsOptional()
    @IsArray()
    @ArrayUnique()
    permissionIds?: number[];
}
