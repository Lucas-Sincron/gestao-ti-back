import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientContactEntity } from '../entities/client-contact.entity';
import { CreateClientContactDto } from '../dto/clientContact/create-client-contact.dto';
import { UpdateClientContactDto } from '../dto/clientContact/update-client-contact.dto';

@Injectable()
export class ClientContactService {
    constructor(
        @InjectRepository(ClientContactEntity)
        private repo: Repository<ClientContactEntity>,
    ) { }

    create(dto: CreateClientContactDto) {
        const entity = this.repo.create(dto as any); // dto deve conter clientId
        return this.repo.save(entity);
    }

    findAllByClient(clientId: number) {
        return this.repo.find({ where: { clientId } });
    }

    findOne(id: number) {
        return this.repo.findOne({ where: { id } });
    }

    async update(id: number, dto: UpdateClientContactDto) {
        const res = await this.repo.update(id, dto);
        if (res.affected === 0) throw new NotFoundException('Contact not found');
        return this.findOne(id);
    }

    remove(id: number) {
        return this.repo.delete(id);
    }
}
