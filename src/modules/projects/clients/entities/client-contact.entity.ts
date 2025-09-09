import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';

import { ClientEntity } from './client.entity';
import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';

@Entity('client_contact')
export class ClientContactEntity extends SincronBaseEntity {
    @Column({ nullable: false })
    name: string;

    @Column({ nullable: true })
    email: string;

    @Column({ nullable: true })
    phone: string;

    @Column({ nullable: true })
    position: string;

    @ManyToOne(() => ClientEntity, (client) => client.contacts, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'client_id' })
    client: ClientEntity;

    // opcional: se você quiser ter a FK explícita no entity
    @Column({ name: 'client_id', type: 'int', nullable: false })
    clientId: number;
}