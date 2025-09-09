import { Entity, Column, PrimaryGeneratedColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { BacklogItem } from './backlog-item.entity';
import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';
import { Backlog } from './backlog.entity';

@Entity({ name: 'sprints' })
export class Sprint extends SincronBaseEntity {
    @Column()
    name: string;

    @Column({ type: 'date' })
    startDate: string;

    @Column({ type: 'date' })
    endDate: string;

    @OneToMany(() => BacklogItem, item => item.sprint)
    items: BacklogItem[];

    @ManyToOne(() => Backlog, backlog => backlog.sprints, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'backlog_id' })
    backlog: Backlog;

    @Column({ name: 'is_active', type: 'boolean', default: false })
    isActive: boolean;
}
