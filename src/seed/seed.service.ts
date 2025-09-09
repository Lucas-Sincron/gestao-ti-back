import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from 'src/modules/auth/permissions/entity/permissions.entity';
import { Role } from 'src/modules/auth/roles/entity/roles.entity';

@Injectable()
export class SeedService implements OnModuleInit {
    constructor(
        @InjectRepository(Permission) private permRepo: Repository<Permission>,
        @InjectRepository(Role) private roleRepo: Repository<Role>,
    ) { }

    // onModuleInit para execucao automatica se quiser (mantem compatibilidade)
    async onModuleInit() {
        // opcional: execute apenas se flag estiver ativa
        if (process.env.RUN_SEED !== 'true') return;
        await this._executeSeed();
    }

    // metodo publico que o runner chama — evita erros de tipo
    async run() {
        await this._executeSeed();
    }

    // logica do seed extraida para um metodo privado (reutilizavel)
    private async _executeSeed() {
        const perms = ['ti.access', 'projects.read', 'projects.create'];
        for (const code of perms) {
            const exists = await this.permRepo.findOne({ where: { code } });
            if (!exists) await this.permRepo.save({ code });
        }

        // criar roles se nao existirem
        const userRole = await this.roleRepo.findOne({ where: { name: 'user' } });
        if (!userRole) {
            const projectsRead = await this.permRepo.findOne({ where: { code: 'projects.read' } });
            await this.roleRepo.save({ name: 'user', description: 'Default user role', permissions: projectsRead ? [projectsRead] : [] });
        }

        const tiRole = await this.roleRepo.findOne({ where: { name: 'ti' } });
        if (!tiRole) {
            const tiPerm = await this.permRepo.findOne({ where: { code: 'ti.access' } });
            await this.roleRepo.save({ name: 'ti', description: 'TI role', permissions: tiPerm ? [tiPerm] : [] });
        }

        const adminRole = await this.roleRepo.findOne({ where: { name: 'admin' } });
        if (!adminRole) {
            const allPerms = await this.permRepo.find();
            await this.roleRepo.save({ name: 'admin', description: 'Administrator', permissions: allPerms });
        }

        console.log('Seed executed.');
    }
}
