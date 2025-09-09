import { ApiProperty } from '@nestjs/swagger';

export class CreateClientContactDto {
  @ApiProperty({ description: 'Nome do contato', example: 'John Doe' })
  name: string;

  @ApiProperty({
    description: 'Email do contato',
    example: 'john.doe@example.com',
    required: false,
  })
  email?: string;

  @ApiProperty({
    description: 'Telefone do contato',
    example: '+1234567890',
    required: false,
  })
  phone?: string;

  @ApiProperty({
    description: 'Cargo do contato',
    example: 'Manager',
    required: false,
  })
  position?: string;

  @ApiProperty({
    description: 'ID do cliente associado ao contato',
    example: 1,
  })
  clientId: number;
}
