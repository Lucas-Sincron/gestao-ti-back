import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn, IsInt, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export const SPRINT_STATUSES = ['TODO', 'DOING', 'DONE'] as const;
export const KANBAN_STATUSES = [
    'INSTALATION',
    'SUPORT',
    'SEARCH',
    'NEWSTORIE',
    'TRAINING',
    'OTHER',
    'DOING',
    'DONE'
] as const;

export type UpdateContext = 'kanban' | 'sprint';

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

    @ApiProperty({ required: false })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isInBacklog?: boolean;

    @ApiProperty({ required: false })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isInKanban?: boolean;

    @ApiProperty({ required: false })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isOpen?: boolean;

    // contexto opcional: 'kanban' | 'sprint'
    @ApiProperty({ required: false, description: "Contexto do movimento: 'kanban' ou 'sprint'" })
    @IsOptional()
    @IsIn(['kanban', 'sprint'])
    context?: 'kanban' | 'sprint';
}
