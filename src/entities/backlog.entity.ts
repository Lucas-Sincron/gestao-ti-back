import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { BacklogItem } from './backlog-item.entity';
import { SincronBaseEntity } from './Sincron-Base.Entity';

@Entity({ name: 'backlogs' })
export class Backlog extends SincronBaseEntity {


    @Column()
    title: string;

    @Column({ nullable: true, type: 'text' })
    description?: string;

    @OneToMany(() => BacklogItem, item => item.backlog)
    items: BacklogItem[];


}
