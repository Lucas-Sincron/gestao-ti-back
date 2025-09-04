import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    CreateDateColumn,
    UpdateDateColumn,
    JoinColumn,
} from 'typeorm';
import { BacklogItem } from './backlog-item.entity';

export type ItemStepType = 'CONTACT' | 'NOTES' | 'TIMEWORKED' | 'LINKS' | 'AGEND';

@Entity({ name: 'item_steps' })
export class ItemStep {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => BacklogItem, item => (item as any).steps, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'item_id' })
    item: BacklogItem;

    @Column({ type: 'varchar', length: 20 })
    type: ItemStepType;

    // CONTACT fields
    @Column({ name: 'contact_name', nullable: true })
    contactName?: string;

    @Column({ name: 'contact_phone', nullable: true })
    contactPhone?: string;

    @Column({ name: 'contact_email', nullable: true })
    contactEmail?: string;

    // NOTES fields
    @Column({ name: 'note_title', nullable: true })
    noteTitle?: string;

    @Column({ name: 'note_text', type: 'text', nullable: true })
    noteText?: string;

    // TIMEWORKED fields
    @Column({ name: 'time_worked_name', nullable: true })
    timeWorkedName?: string;

    @Column({ name: 'time_worked_minutes', type: 'int', nullable: true })
    timeWorkedMinutes?: number;

    // LINKS (salvo como JSON string)
    @Column({ name: 'links_json', type: 'text', nullable: true })
    linksJson?: string | null;

    // AGEND (usar DATETIME para MySQL)
    // explicito name 'agenda_at' para facilitar migrations/SQL
    @Column({ name: 'agenda_at', type: 'datetime', nullable: true })
    agendaAt?: Date | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
