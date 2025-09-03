import {
    Entity, Column, ManyToOne, JoinColumn
} from 'typeorm';
import { Backlog } from './backlog.entity';
import { Sprint } from './sprint.entity';
import { SincronBaseEntity } from './Sincron-Base.Entity';

export type ItemType = 'KANBAN_ITEM' | 'STORY' | 'TASK';
export type ItemStatus =
    | 'INSTALATION' | 'SUPORT' | 'SEARCH' | 'NEWSTORIE' | 'TRAINING' | 'OTTERS' | 'DOING' | 'DONE'
    | 'TODO' | 'DOING' | 'DONE';

@Entity({ name: 'backlog_items' })
export class BacklogItem extends SincronBaseEntity {
    @Column()
    title: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'varchar' })
    type: ItemType;

    // status aceita todos os valores possíveis; validação é feita no service/dto
    @Column({ type: 'varchar', default: 'TODO' })
    status: ItemStatus;

    @Column({ nullable: true, type: 'int' })
    priority?: number;

    @Column({ type: 'int', nullable: true })
    estimateHours?: number;

    @ManyToOne(() => Backlog, backlog => backlog.items, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'backlog_id' })
    backlog: Backlog;

    @ManyToOne(() => Sprint, sprint => sprint.items, { nullable: true })
    @JoinColumn({ name: 'sprint_id' })
    sprint?: Sprint;

    // assignee como id numérico (quando criar User, transforme em ManyToOne)
    @Column({ name: 'assignee_id', type: 'int', nullable: true })
    assigneeId?: number | null;
}
