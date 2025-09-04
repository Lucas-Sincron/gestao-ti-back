import { ApiProperty } from '@nestjs/swagger';
import {
    IsNotEmpty,
    IsString,
    IsOptional,
    IsEnum,
    ValidateIf,
    IsISO8601,
    IsInt,
    Min,
    IsArray,
    ArrayNotEmpty,
    IsUrl,
} from 'class-validator';

export enum ITEM_STEP_TYPES {
    CONTACT = 'CONTACT',
    NOTES = 'NOTES',
    TIMEWORKED = 'TIMEWORKED',
    LINKS = 'LINKS',
    AGEND = 'AGEND',
}

export class CreateStepDto {
    @ApiProperty({ enum: ITEM_STEP_TYPES })
    @IsEnum(ITEM_STEP_TYPES)
    type: ITEM_STEP_TYPES;

    // CONTACT
    @ValidateIf(o => o.type === ITEM_STEP_TYPES.CONTACT)
    @IsNotEmpty()
    @IsString()
    contactName?: string;

    @ValidateIf(o => o.type === ITEM_STEP_TYPES.CONTACT)
    @IsOptional()
    @IsString()
    contactPhone?: string;

    @ValidateIf(o => o.type === ITEM_STEP_TYPES.CONTACT)
    @IsOptional()
    @IsString()
    contactEmail?: string;

    // NOTES
    @ValidateIf(o => o.type === ITEM_STEP_TYPES.NOTES)
    @IsNotEmpty()
    @IsString()
    noteTitle?: string;

    @ValidateIf(o => o.type === ITEM_STEP_TYPES.NOTES)
    @IsOptional()
    @IsString()
    noteText?: string;

    // TIMEWORKED
    @ValidateIf(o => o.type === ITEM_STEP_TYPES.TIMEWORKED)
    @IsNotEmpty()
    @IsString()
    timeWorkedName?: string;

    @ValidateIf(o => o.type === ITEM_STEP_TYPES.TIMEWORKED)
    @IsNotEmpty()
    @IsInt()
    @Min(0)
    timeWorkedMinutes?: number;

    // LINKS
    @ValidateIf(o => o.type === ITEM_STEP_TYPES.LINKS)
    @IsOptional()
    @IsArray()
    @ArrayNotEmpty()
    @IsUrl({}, { each: true })
    links?: string[];

    // AGEND
    @ValidateIf(o => o.type === ITEM_STEP_TYPES.AGEND)
    @IsNotEmpty()
    @IsISO8601()
    agendaAt?: string; // ISO string
}
