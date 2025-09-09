// src/modules/clients/entities/client.entity.ts

import { ClientContactEntity } from "./client-contact.entity";
import { Column, Entity, OneToMany } from "typeorm";
import { SincronBaseEntity } from "src/entities/Sincron-Base.Entity";
import { ProjectEntity } from "../../projects/entities/projects.entity";

@Entity('client')
export class ClientEntity extends SincronBaseEntity {
    @Column({ nullable: true, length: 20 })
    cnpj: string;

    @Column({ nullable: true })
    name: string;

    @Column({ nullable: true, name: 'fantasy_name' })
    fantasyName: string;

    @OneToMany(() => ProjectEntity, (project) => project.client)
    projects: ProjectEntity[];

    @OneToMany(() => ClientContactEntity, (contact) => contact.client, { cascade: true })
    contacts: ClientContactEntity[];
}
