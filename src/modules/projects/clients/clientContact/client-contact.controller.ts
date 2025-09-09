import { Controller, Post, Body, Param, Get, Patch, Delete } from '@nestjs/common';
import { ClientContactService } from './client-contact.service';
import { CreateClientContactDto } from '../dto/clientContact/create-client-contact.dto';
import { UpdateClientContactDto } from '../dto/clientContact/update-client-contact.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('clients-contacts')
@Controller('clients/:clientId/contacts')
export class ClientContactController {
    constructor(private readonly service: ClientContactService) { }

    @Post()
    @ApiOperation({ summary: 'Cria um novo contato para um cliente' })
    @ApiResponse({ status: 201, description: 'O contato foi criado com sucesso.' })
    @ApiResponse({ status: 400, description: 'Requisição inválida.' })
    @ApiParam({ name: 'clientId', description: 'ID do cliente' })
    @ApiBody({ type: CreateClientContactDto })
    create(@Param('clientId') clientId: string, @Body() dto: CreateClientContactDto) {
        return this.service.create({ ...dto, clientId: Number(clientId) });
    }

    @Get()
    @ApiOperation({ summary: 'Lista todos os contatos de um cliente' })
    @ApiResponse({ status: 200, description: 'Retorna a lista de todos os contatos do cliente.' })
    @ApiParam({ name: 'clientId', description: 'ID do cliente' })
    findAll(@Param('clientId') clientId: string) {
        return this.service.findAllByClient(Number(clientId));
    }

    @Get(':id')
    @ApiOperation({ summary: 'Busca um contato específico pelo ID' })
    @ApiResponse({ status: 200, description: 'Retorna o contato com o ID especificado.' })
    @ApiResponse({ status: 404, description: 'Contato não encontrado.' })
    @ApiParam({ name: 'clientId', description: 'ID do cliente' })
    @ApiParam({ name: 'id', description: 'ID do contato' })
    findOne(@Param('clientId') _clientId: string, @Param('id') id: string) {
        return this.service.findOne(Number(id));
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualiza um contato' })
    @ApiResponse({ status: 200, description: 'O contato foi atualizado com sucesso.' })
    @ApiResponse({ status: 404, description: 'Contato não encontrado.' })
    @ApiParam({ name: 'clientId', description: 'ID do cliente' })
    @ApiParam({ name: 'id', description: 'ID do contato' })
    update(@Param('id') id: string, @Body() dto: UpdateClientContactDto) {
        return this.service.update(Number(id), dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Deleta um contato' })
    @ApiResponse({ status: 200, description: 'O contato foi deletado com sucesso.' })
    @ApiResponse({ status: 404, description: 'Contato não encontrado.' })
    @ApiParam({ name: 'clientId', description: 'ID do cliente' })
    @ApiParam({ name: 'id', description: 'ID do contato' })
    remove(@Param('id') id: string) {
        return this.service.remove(Number(id));
    }
}
