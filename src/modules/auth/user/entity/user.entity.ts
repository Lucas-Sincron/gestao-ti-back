import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable, Index } from 'typeorm';
import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';
import { Role } from '../../roles/entity/roles.entity';

@Entity('users')
export class User extends SincronBaseEntity {


    @Index({ unique: true })
    @Column({ length: 150 })
    email: string;

    @Column({ length: 150 })
    name: string;

    @Column()
    password: string; // hashed password

    @ManyToMany(() => Role, role => role.users, { eager: true })
    @JoinTable({ name: 'user_roles' })
    roles: Role[];

    @Column({ default: true })
    isActive: boolean;

    @Column({ default: 0 })
    tokenVersion: number;
}
