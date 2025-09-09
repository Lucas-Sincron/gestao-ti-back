import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Role } from './entity/roles.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import {
    Permission


} from '../permissions/entity/permissions.entity';
@Injectable()
export class RolesService {
    constructor(
        @InjectRepository(Role) private roleRepo: Repository<Role>,
        @InjectRepository(Permission) private permRepo: Repository<Permission>,
    ) { }

    async create(dto: CreateRoleDto): Promise<Role> {
        const exists = await this.roleRepo.findOne({ where: { name: dto.name } });
        if (exists) throw new BadRequestException('Role name already exists');

        const role = this.roleRepo.create({
            name: dto.name,
            description: dto.description,
        });

        if (dto.permissionIds && dto.permissionIds.length > 0) {
            const perms = await this.permRepo.find({ where: { id: In(dto.permissionIds) } });
            if (perms.length !== dto.permissionIds.length) {
                throw new BadRequestException('One or more permissions not found');
            }
            role.permissions = perms;
        }

        return this.roleRepo.save(role);
    }

    async findAll() {
        return this.roleRepo.find({ order: { id: 'ASC' } });
    }

    async findById(id: number) {
        const role = await this.roleRepo.findOne({ where: { id } });
        if (!role) throw new NotFoundException('Role not found');
        return role;
    }

    async findByName(name: string) {
        return this.roleRepo.findOne({ where: { name } });
    }

    async update(id: number, dto: UpdateRoleDto) {
        const role = await this.findById(id);
        if (dto.name && dto.name !== role.name) {
            const exists = await this.roleRepo.findOne({ where: { name: dto.name } });
            if (exists) throw new BadRequestException('Role name already exists');
        }
        if (dto.permissionIds) {
            const perms = await this.permRepo.find({ where: { id: In(dto.permissionIds) } });
            if (perms.length !== dto.permissionIds.length) {
                throw new BadRequestException('One or more permissions not found');
            }
            role.permissions = perms;
        }
        Object.assign(role, { name: dto.name ?? role.name, description: dto.description ?? role.description });
        return this.roleRepo.save(role);
    }

    async remove(id: number) {
        const role = await this.findById(id);
        return this.roleRepo.remove(role);
    }

    async assignPermissions(roleId: number, permissionIds: number[]) {
        const role = await this.findById(roleId);
        const perms = await this.permRepo.find({ where: { id: In(permissionIds) } });
        if (perms.length !== permissionIds.length) {
            throw new BadRequestException('One or more permissions not found');
        }
        role.permissions = perms;
        return this.roleRepo.save(role);
    }
}
