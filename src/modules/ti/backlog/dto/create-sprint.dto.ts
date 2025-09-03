import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString } from 'class-validator';

export class CreateSprintDto {
    @ApiProperty()
    @IsString()
    name: string;

    @ApiProperty({ description: 'YYYY-MM-DD' })
    @IsDateString()
    startDate: string;
}
