import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable, Index } from 'typeorm';

import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';
import { User } from '../../user/entity/user.entity';
import { Permission } from '../../permissions/entity/permissions.entity';

@Entity('roles')
export class Role extends SincronBaseEntity {


      @Index({ unique: true })
  @Column({ length: 100 })
  name: string; // ex: 'admin', 'editor'

  @Column({ type: 'text', nullable: true })
  description?: string;

  @ManyToMany(() => Permission, { eager: true })
  @JoinTable({ name: 'role_permissions' })
  permissions: Permission[];

  @ManyToMany(() => User, user => user.roles)
  users: User[];
}
