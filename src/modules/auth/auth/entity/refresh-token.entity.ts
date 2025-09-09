import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    CreateDateColumn,
    Index,
} from 'typeorm';
import { User } from '../../user/entity/user.entity';
import { SincronBaseEntity } from 'src/entities/Sincron-Base.Entity';

@Entity('refresh_tokens')
export class RefreshToken extends SincronBaseEntity {


    @Index({ unique: true })
    @Column({ length: 64 })
    jti: string; // uuid

    @ManyToOne(() => User, { eager: false, onDelete: 'CASCADE' })
    user: User;

    @Column({ type: 'timestamp' })
    expiresAt: Date;

    @Column({ default: false })
    revoked: boolean;

}
