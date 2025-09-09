
import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ description: 'Nome do projeto', example: 'Project X' })
  @IsString()
  @IsOptional()
  projectName: string;

  @ApiProperty({
    description: 'ID do cliente associado ao projeto',
    example: 1,
  })
  @IsNumber()
  @IsOptional()
  clientId: number;

  @ApiProperty({ description: 'Número do pedido do projeto', example: 123 })
  @IsNumber()
  @IsOptional()
  orderNumber: number;

  @ApiProperty({ description: 'Quadro do projeto', example: 'board-comercial' })
  @IsString()
  @IsOptional()
  board: string;

  @ApiProperty({ description: 'Coluna do quadro do projeto', example: 'To Do' })
  @IsString()
  @IsOptional()
  boardColumn: string;
}
