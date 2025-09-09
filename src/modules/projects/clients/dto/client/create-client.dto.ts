import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateClientDto {
  @ApiProperty({
    description: 'CNPJ do cliente',
    example: '00.000.000/0001-00',
  })
  @IsString()
  @IsOptional()
  cnpj?: string;

  @ApiProperty({ description: 'Nome do cliente', example: 'Client Name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({
    description: 'Nome fantasia do cliente',
    example: 'Fantasy Name',
  })
  @IsString()
  @IsOptional()
  fantasyName?: string;
}
