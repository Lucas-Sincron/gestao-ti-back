// src/modules/project/entities/project.entity.ts
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";

import { SincronBaseEntity } from "src/entities/Sincron-Base.Entity";
import { ClientEntity } from "../../clients/entities/client.entity";

@Entity('project')
@Index(['clientId'])
@Index('IDX_order_number', ['orderNumber'])
export class ProjectEntity extends SincronBaseEntity {
    @Column({ nullable: true, name: 'project_name' })
    projectName: string;

    @Column({ nullable: true, name: 'order_number', type: 'int' })
    orderNumber: number;

    @Column({ name: 'client_id', type: 'int', nullable: true })
    clientId: number;

    @ManyToOne(() => ClientEntity, client => client.projects)
    @JoinColumn({ name: 'client_id' })
    client: ClientEntity;

    @Column({ default: "board-comercial" })
    board: string;

    @Column({ default: "board-comercial_col-pre" })
    boardColumn: string;

    // boolean corretamente tipado; default true (ativos por padrão)
    @Column({ type: 'boolean', default: true, name: 'is_active' })
    isActive: boolean;
}
