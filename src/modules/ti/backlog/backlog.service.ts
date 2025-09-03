// src/modules/ti/backlog/backlog.service.ts
import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Backlog } from '../../../entities/backlog.entity';
import { BacklogItem } from '../../../entities/backlog-item.entity';
import { Sprint } from '../../../entities/sprint.entity';
import { CreateBacklogDto } from './dto/create-backlog.dto';
import { CreateItemDto, ITEM_TYPES } from './dto/create-item.dto';
import { UpdateItemDto, SPRINT_STATUSES, KANBAN_STATUSES } from './dto/update-item.dto';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { BacklogGateway } from './backlog.gateway';

/**
 * Atenção:
 * - Se estiver usando TypeORM >= 0.3 (DataSource), substitua Connection por DataSource
 *   e this.connection.transaction(...) por this.dataSource.transaction(...)
 */

@Injectable()
export class BacklogService {
    private readonly logger = new Logger(BacklogService.name);

    constructor(
        @InjectRepository(Backlog) private backlogRepo: Repository<Backlog>,
        @InjectRepository(BacklogItem) private itemRepo: Repository<BacklogItem>,
        @InjectRepository(Sprint) private sprintRepo: Repository<Sprint>,
        private connection: DataSource, // troque por DataSource se usar typeorm >=0.3
        private readonly gateway: BacklogGateway,
    ) { }

    // -------------------------
    // Backlog
    // -------------------------
    async createBacklog(dto: CreateBacklogDto) {
        const b = this.backlogRepo.create({ title: dto.title, description: dto.description });
        const saved = await this.backlogRepo.save(b);
        return saved;
    }

    async getBacklog(id: number) {
        const backlog = await this.backlogRepo.findOne({
            where: { id },
            relations: ['items', 'items.sprint'],
        });
        if (!backlog) throw new NotFoundException('Backlog not found');
        return backlog;
    }

    // -------------------------
    // Items (tasks)
    // -------------------------
    async createItem(dto: CreateItemDto) {
        const backlog = await this.backlogRepo.findOne({ where: { id: dto.backlogId } });
        if (!backlog) throw new NotFoundException('Backlog not found');

        if (!ITEM_TYPES.includes(dto.type as any)) {
            throw new BadRequestException('Invalid item type');
        }

        const item = this.itemRepo.create({
            title: dto.title,
            description: dto.description,
            type: dto.type,
            backlog: backlog,
            sprint: dto.sprintId ? ({ id: dto.sprintId } as any) : null,
            assigneeId: dto.assigneeId ?? null,
            priority: dto.priority,
            estimateHours: dto.estimateHours,
        });

        const saved = await this.itemRepo.save(item);

        // Emit real-time update for this backlog
        try {
            const payload = await this.buildRealtimePayload(dto.backlogId);
            this.gateway.broadcastBacklog(dto.backlogId, payload);
        } catch (err) {
            this.logger.warn('Could not broadcast backlog after createItem: ' + String(err));
        }

        return saved;
    }

    async getItem(id: number) {
        const item = await this.itemRepo.findOne({ where: { id }, relations: ['backlog', 'sprint'] });
        if (!item) throw new NotFoundException('Item not found');
        return item;
    }

    async updateItem(id: number, dto: UpdateItemDto) {
        const item = await this.itemRepo.findOne({ where: { id }, relations: ['backlog'] });
        if (!item) throw new NotFoundException('Item not found');

        // Validate status based on type
        if (dto.status) {
            if (item.type === 'KANBAN_ITEM') {
                if (!KANBAN_STATUSES.includes(dto.status as any)) {
                    throw new BadRequestException(`Invalid status for KANBAN_ITEM. Allowed: ${KANBAN_STATUSES.join(',')}`);
                }
            } else {
                if (!SPRINT_STATUSES.includes(dto.status as any)) {
                    throw new BadRequestException(`Invalid status for sprint item. Allowed: ${SPRINT_STATUSES.join(',')}`);
                }
            }
        }

        // Apply updates
        if (dto.title !== undefined) item.title = dto.title;
        if (dto.description !== undefined) item.description = dto.description;
        if (dto.status !== undefined) item.status = dto.status as any;
        if (dto.sprintId !== undefined) item.sprint = dto.sprintId ? ({ id: dto.sprintId } as any) : null;
        if (dto.assigneeId !== undefined) item.assigneeId = dto.assigneeId ?? null;
        if (dto.priority !== undefined) item.priority = dto.priority;
        if (dto.estimateHours !== undefined) item.estimateHours = dto.estimateHours;

        const saved = await this.itemRepo.save(item);

        // Broadcast update
        try {
            // backlog relation was loaded above
            const backlogId = (saved.backlog && (saved.backlog as any).id) ? (saved.backlog as any).id : null;
            if (backlogId) {
                const payload = await this.buildRealtimePayload(backlogId);
                this.gateway.broadcastBacklog(backlogId, payload);
            } else {
                // fallback: refetch item to get backlog
                const fresh = await this.itemRepo.findOne({ where: { id }, relations: ['backlog'] });
                if (fresh?.backlog?.id) {
                    const payload = await this.buildRealtimePayload(fresh.backlog.id);
                    this.gateway.broadcastBacklog(fresh.backlog.id, payload);
                }
            }
        } catch (err) {
            this.logger.warn('Could not broadcast backlog after updateItem: ' + String(err));
        }

        return saved;
    }

    async deleteItem(id: number) {
        const exist = await this.itemRepo.findOne({ where: { id }, relations: ['backlog'] });
        if (!exist) throw new NotFoundException('Item not found');

        const backlogId = exist.backlog?.id;
        await this.itemRepo.delete(id);

        // Broadcast update
        try {
            if (backlogId) {
                const payload = await this.buildRealtimePayload(backlogId);
                this.gateway.broadcastBacklog(backlogId, payload);
            }
        } catch (err) {
            this.logger.warn('Could not broadcast backlog after deleteItem: ' + String(err));
        }

        return { ok: true };
    }

    // -------------------------
    // Sprints
    // -------------------------
    async createSprint(dto: CreateSprintDto) {
        const s = new Date(dto.startDate);
        if (isNaN(s.getTime())) throw new BadRequestException('startDate invalid');
        const end = new Date(s);
        end.setDate(s.getDate() + 27);

        const sprint = this.sprintRepo.create({
            name: dto.name,
            startDate: s.toISOString().slice(0, 10),
            endDate: end.toISOString().slice(0, 10),
        });
        const saved = await this.sprintRepo.save(sprint);

        // Optionally broadcast — depends if you want to notify all backlogs / clients
        // (Sprints are not directly tied to backlog in this model; if they are, emit per backlog)
        return saved;
    }

    async getSprintItems(sprintId: number) {
        const sprint = await this.sprintRepo.findOne({ where: { id: sprintId } });
        if (!sprint) throw new NotFoundException('Sprint not found');

        const items = await this.itemRepo.find({
            where: { sprint: { id: sprintId } as any },
            relations: ['backlog', 'sprint'],
            order: { priority: 'DESC', id: 'ASC' },
        });
        return { sprint, items };
    }

    // -------------------------
    // Real-time payload building & helpers
    // -------------------------
    /**
     * Monta o payload enviado via websocket para a room do backlog:
     * {
     *  backlogId,
     *  kanban: [...],
     *  sprint: { meta: Sprint | null, items: [...] } | null,
     *  ts: ISO timestamp
     * }
     *
     * opts.sprintId: se fornecido, pega esse sprint (anterior) ao invés do sprint ativo
     */
    async buildRealtimePayload(backlogId: number, opts?: { sprintId?: number | null }) {
        // kanban items
        const kanban = await this.itemRepo.find({
            where: { backlog: { id: backlogId } as any, type: 'KANBAN_ITEM' },
            relations: ['sprint'],
            order: { priority: 'DESC', id: 'ASC' },
        });

        // sprint (ativo ou específico)
        let sprint: Sprint | null = null;
        let sprintItems: BacklogItem[] = [];

        if (opts?.sprintId) {
            sprint = await this.sprintRepo.findOne({ where: { id: opts.sprintId } });
        } else {
            const today = new Date().toISOString().slice(0, 10);
            // query builder to find active sprint
            sprint = await this.sprintRepo.createQueryBuilder('s')
                .where('s.startDate <= :today AND s.endDate >= :today', { today })
                .getOne();
        }

        if (sprint) {
            sprintItems = await this.itemRepo.find({
                where: { backlog: { id: backlogId } as any, sprint: { id: sprint.id } as any },
                relations: ['sprint'],
                order: { priority: 'DESC', id: 'ASC' },
            });
        }

        return {
            backlogId,
            kanban,
            sprint: sprint ? { meta: sprint, items: sprintItems } : null,
            ts: new Date().toISOString(),
        };
    }

    // -------------------------
    // Utility: force broadcast (can be usado por cron/endpoint)
    // -------------------------
    async broadcastBacklogNow(backlogId: number, opts?: { sprintId?: number | null }) {
        try {
            const payload = await this.buildRealtimePayload(backlogId, opts);
            this.gateway.broadcastBacklog(backlogId, payload);
            return { ok: true };
        } catch (err) {
            this.logger.error('broadcastBacklogNow error: ' + String(err));
            throw err;
        }
    }
}
