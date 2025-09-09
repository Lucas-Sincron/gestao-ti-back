import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from './entity/permissions.entity';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Injectable()
export class PermissionsService {
    constructor(@InjectRepository(Permission) private permRepo: Repository<Permission>) { }

    async create(dto: CreatePermissionDto) {
        const exists = await this.permRepo.findOne({ where: { code: dto.code } });
        if (exists) throw new BadRequestException('Permission code already exists');
        const p = this.permRepo.create({ code: dto.code, description: dto.description });
        return this.permRepo.save(p);
    }

    async findAll() {
        return this.permRepo.find({ order: { code: 'ASC' } });
    }

    async findById(id: number) {
        const p = await this.permRepo.findOne({ where: { id } });
        if (!p) throw new NotFoundException('Permission not found');
        return p;
    }

    async findByCode(code: string) {
        return this.permRepo.findOne({ where: { code } });
    }

    async update(id: number, dto: UpdatePermissionDto) {
        const p = await this.findById(id);
        if (dto.code && dto.code !== p.code) {
            const exists = await this.permRepo.findOne({ where: { code: dto.code } });
            if (exists) throw new BadRequestException('Permission code already exists');
        }
        Object.assign(p, dto);
        return this.permRepo.save(p);
    }

    async remove(id: number) {
        const p = await this.findById(id);
        return this.permRepo.remove(p);
    }
}
