// src/seed/seed.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { Permission } from 'src/modules/auth/permissions/entity/permissions.entity';
import { Role } from 'src/modules/auth/roles/entity/roles.entity';
@Module({
    imports: [TypeOrmModule.forFeature([Permission, Role])],
    providers: [SeedService],
    exports: [SeedService],
})
export class SeedModule { }
