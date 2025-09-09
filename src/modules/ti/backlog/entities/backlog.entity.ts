import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { BacklogItem } from './backlog-item.entity';
import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';
import { Sprint } from './sprint.entity';

@Entity({ name: 'backlogs' })
export class Backlog extends SincronBaseEntity {


    @Column()
    title: string;

    @Column({ nullable: true, type: 'text' })
    description?: string;

    @OneToMany(() => BacklogItem, item => item.backlog)
    items: BacklogItem[];

    @OneToMany(() => Sprint, sprint => sprint.backlog)
    sprints: Sprint[];
}
