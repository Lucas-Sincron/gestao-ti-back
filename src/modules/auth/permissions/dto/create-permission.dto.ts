import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePermissionDto {
    @ApiProperty({ example: 'users.read' })
    @IsString()
    code: string;

    @ApiPropertyOptional({ example: 'Allow reading users', required: false })
    @IsOptional()
    @IsString()
    description?: string;
}
