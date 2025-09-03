import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export const SPRINT_STATUSES = ['TODO', 'DOING', 'DONE'] as const;
export const KANBAN_STATUSES = [
    'INSTALATION', 'SUPORT', 'SEARCH', 'NEWSTORIE', 'TRAINING', 'OTTERS', 'DOING', 'DONE'
] as const;

export class UpdateItemDto {
    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    title?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ required: false, enum: [...SPRINT_STATUSES, ...KANBAN_STATUSES] })
    @IsOptional()
    @IsIn([...SPRINT_STATUSES, ...KANBAN_STATUSES])
    status?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    sprintId?: number | null;

    @ApiProperty({ required: false })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    assigneeId?: number | null;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsInt()
    priority?: number;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsInt()
    estimateHours?: number | null;
}
