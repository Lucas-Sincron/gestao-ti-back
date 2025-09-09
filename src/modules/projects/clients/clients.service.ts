import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientEntity } from './entities/client.entity';
import { CreateClientDto } from './dto/client/create-client.dto';
import { UpdateClientDto } from './dto/client/update-client.dto';

@Injectable()
export class ClientsService {
    constructor(
        @InjectRepository(ClientEntity)
        private clientsRepository: Repository<ClientEntity>,
    ) { }

    create(createClientDto: CreateClientDto) {
        console.log('service', createClientDto)
        return this.clientsRepository.save(createClientDto);
    }

    findAll() {
        return this.clientsRepository.find({ relations: ['contacts'] });
    }

    findOne(id: number) {
        return this.clientsRepository.findOneBy({ id });
    }

    update(id: number, updateClientDto: UpdateClientDto) {
        return this.clientsRepository.update(id, updateClientDto);
    }

    remove(id: number) {
        return this.clientsRepository.delete(id);
    }
}
