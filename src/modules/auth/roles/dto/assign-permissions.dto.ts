import { IsArray, ArrayNotEmpty, ArrayUnique, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignPermissionsDto {
    @ApiProperty({ example: [1, 2] })
    @IsArray()
    @ArrayNotEmpty()
    @ArrayUnique()
    @IsNumber({}, { each: true })
    permissionIds: number[];
}
