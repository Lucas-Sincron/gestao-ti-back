import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Like } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entity/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Role } from '../roles/entity/roles.entity';
import { AssignRolesDto } from './dto/assign-roles.dto';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User) private userRepo: Repository<User>,
        @InjectRepository(Role) private roleRepo: Repository<Role>,
    ) { }

    /**
     * Create user with hashed password. Optionally assign roles by ids.
     */
    async create(dto: CreateUserDto): Promise<User> {
        const exists = await this.userRepo.findOne({ where: { email: dto.email } });
        if (exists) throw new BadRequestException('Email already registered');

        const hashed = await bcrypt.hash(dto.password, 10);
        const user = this.userRepo.create({
            email: dto.email,
            name: dto.name,
            password: hashed,
            isActive: true,
        });

        if (dto.roles && dto.roles.length > 0) {
            const roles = await this.roleRepo.findByIds(dto.roles);
            user.roles = roles;
        }

        return this.userRepo.save(user);
    }

    /**
     * Paginated list. page and limit are strings coming from query params typically.
     */
    async findAll(query: { page?: string; limit?: string; search?: string }) {
        const page = Math.max(parseInt(query.page || '1', 10), 1);
        const limit = Math.min(Math.max(parseInt(query.limit || '10', 10), 1), 100);
        const skip = (page - 1) * limit;

        const where: FindOptionsWhere<User>[] = [];
        if (query.search) {
            where.push({ name: Like(`%${query.search}%`) });
            where.push({ email: Like(`%${query.search}%`) });
        }

        const [items, total] = await this.userRepo.findAndCount({
            where: where.length ? where : undefined,
            order: { id: 'DESC' },
            take: limit,
            skip,
        });

        return {
            items,
            meta: {
                total,
                page,
                limit,
                lastPage: Math.ceil(total / limit),
            },
        };
    }

    async findById(id: number) {
        const user = await this.userRepo.findOne({ where: { id } });
        if (!user) throw new NotFoundException('User not found');
        return user;
    }

    async findByEmail(email: string) {
        return this.userRepo.findOne({ where: { email } });
    }

    async update(id: number, dto: UpdateUserDto) {
        const user = await this.findById(id);
        if (dto.email && dto.email !== user.email) {
            const exists = await this.userRepo.findOne({ where: { email: dto.email } });
            if (exists) throw new BadRequestException('Email already in use');
        }
        Object.assign(user, dto);
        // do not allow password change here
        return this.userRepo.save(user);
    }

    async remove(id: number) {
        const user = await this.findById(id);
        // soft delete pattern: set isActive to false
        user.isActive = false;
        await this.userRepo.save(user);
        return { ok: true };
    }

    /**
     * Assign roles to a user by role ids. Replaces existing roles.
     */
    async assignRoles(userId: number, dto: AssignRolesDto) {
        const user = await this.findById(userId);
        const roles = await this.roleRepo.findByIds(dto.roleIds || []);
        if (roles.length !== (dto.roleIds || []).length) {
            throw new BadRequestException('One or more roles not found');
        }
        user.roles = roles;
        // increment tokenVersion to force logout/refresh invalidation for tokens
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        return this.userRepo.save(user);
    }

    /**
     * Change password verifying current password.
     */
    async changePassword(userId: number, currentPassword: string, newPassword: string) {
        const user = await this.findById(userId);
        const match = await bcrypt.compare(currentPassword, user.password);
        if (!match) throw new BadRequestException('Current password is incorrect');

        const hashed = await bcrypt.hash(newPassword, 10);
        user.password = hashed;
        // increment tokenVersion to invalidate sessions
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await this.userRepo.save(user);
        return { ok: true };
    }

    /**
     * Admin reset password (no current password required).
     */
    async resetPassword(userId: number, newPassword: string) {
        const user = await this.findById(userId);
        const hashed = await bcrypt.hash(newPassword, 10);
        user.password = hashed;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await this.userRepo.save(user);
        return { ok: true };
    }

    async incrementTokenVersion(userId: number): Promise<void> {
        const user = await this.findById(userId); // já levanta NotFound se nao existir
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await this.userRepo.save(user);
    }
}
