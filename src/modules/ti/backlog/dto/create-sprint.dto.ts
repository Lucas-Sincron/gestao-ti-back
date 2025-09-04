import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsInt, IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSprintDto {
    @ApiProperty()
    @IsString()
    name: string;

    @ApiProperty({ description: 'YYYY-MM-DD' })
    @IsDateString()
    startDate: string;

    @ApiProperty({ description: 'backlogId that this sprint belongs to' })
    @Type(() => Number)
    @IsInt()
    backlogId: number;

    @ApiProperty({ required: false, description: 'Se true, marca esta sprint como ativa para o backlog' })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
