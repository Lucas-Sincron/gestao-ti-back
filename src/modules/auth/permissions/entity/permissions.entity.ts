import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';
import { Entity, PrimaryGeneratedColumn, Column, Index, ManyToMany } from 'typeorm';
import { Role } from '../../roles/entity/roles.entity';

@Entity('permissions')
export class Permission extends SincronBaseEntity {

    @Index({ unique: true })
    @Column({ length: 150 })
    code: string; // ex: 'users.read', 'projects.create'

    @Column({ type: 'text', nullable: true })
    description?: string;

    @ManyToMany(() => Role, role => role.permissions)
    roles: Role[];
}
