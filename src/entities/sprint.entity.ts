import { Entity, Column, OneToMany } from 'typeorm';
import { BacklogItem } from './backlog-item.entity';
import { SincronBaseEntity } from './Sincron-Base.Entity';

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
}
