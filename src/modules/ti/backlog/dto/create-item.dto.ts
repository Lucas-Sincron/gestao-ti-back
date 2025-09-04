import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn, IsInt, Min, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export const ITEM_TYPES = ['KANBAN_ITEM', 'STORY', 'TASK'] as const;

export class CreateItemDto {
    @ApiProperty()
    @IsString()
    title: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ enum: ITEM_TYPES })
    @IsIn(ITEM_TYPES)
    type: typeof ITEM_TYPES[number];

    @ApiProperty()
    @Type(() => Number)
    @IsInt()
    backlogId: number;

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
    @Min(1)
    priority?: number;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsInt()
    estimateHours?: number;

    @ApiProperty({ required: false, description: 'Se true, o item aparece no backlog' })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isInBacklog?: boolean = true;

    @ApiProperty({ required: false, description: 'Se true, o item aparece no Kanban' })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isInKanban?: boolean = false;

    @ApiProperty({ required: false, description: 'Se true, item está aberto e deve ser retornado' })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    isOpen?: boolean = true;
}
