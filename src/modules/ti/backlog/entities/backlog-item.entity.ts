import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Backlog } from './backlog.entity';
import { Sprint } from './sprint.entity';
import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';
import { ItemStep } from './item-step.entity';

export type ItemType = 'KANBAN_ITEM' | 'STORY' | 'TASK';
export type ItemStatus =
    | 'INSTALATION'
    | 'SUPORT'
    | 'SEARCH'
    | 'NEWSTORIE'
    | 'TRAINING'
    | 'OTHER'
    | 'TODO'
    | 'DOING'
    | 'DONE';

@Entity({ name: 'backlog_items' })
export class BacklogItem extends SincronBaseEntity {
    @Column()
    title: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'varchar' })
    type: ItemType;

    @Column({ type: 'varchar', default: 'TODO' })
    status: ItemStatus;

    @Column({ name: 'priority', type: 'int', nullable: true })
    priority?: number;

    @Column({ name: 'estimate_hours', type: 'int', nullable: true })
    estimateHours?: number;

    // flags indicam em que "listas" o item aparece (podem ser true simultaneamente)
    @Column({ name: 'is_in_backlog', type: 'boolean', default: true })
    isInBacklog: boolean;

    @Column({ name: 'is_in_kanban', type: 'boolean', default: false })
    isInKanban: boolean;

    // novo: isOpen - se false item é considerado fechado/arquivado e não deve ser retornado
    @Column({ name: 'is_open', type: 'boolean', default: true })
    isOpen: boolean;

    @ManyToOne(() => Backlog, backlog => backlog.items, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'backlog_id' })
    backlog: Backlog;

    @ManyToOne(() => Sprint, sprint => sprint.items, { nullable: true })
    @JoinColumn({ name: 'sprint_id' })
    sprint?: Sprint;

    @Column({ name: 'assignee_id', type: 'int', nullable: true })
    assigneeId?: number | null;

    // steps/etapas (itens-filho)
    @OneToMany(() => ItemStep, step => step.item, { cascade: true })
    steps?: ItemStep[];
}
