import { PartialType, ApiProperty } from '@nestjs/swagger';
import { CreateSprintDto } from './create-sprint.dto';
import { IsOptional, IsBoolean } from 'class-validator';

export class UpdateSprintDto extends PartialType(CreateSprintDto) {
    @ApiProperty({ required: false })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
