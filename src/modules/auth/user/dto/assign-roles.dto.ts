import { IsArray, ArrayNotEmpty, ArrayUnique, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignRolesDto {
    @ApiProperty({ example: [1, 2] })
    @IsArray()
    @ArrayNotEmpty()
    @ArrayUnique()
    @IsNumber({}, { each: true })
    roleIds: number[];
}
