import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Connection } from 'typeorm';
import { Backlog } from '../../../entities/backlog.entity';
import { BacklogItem } from '../../../entities/backlog-item.entity';
import { Sprint } from '../../../entities/sprint.entity';
import { ItemStep } from '../../../entities/item-step.entity';
import { CreateBacklogDto } from './dto/create-backlog.dto';
import { CreateItemDto, ITEM_TYPES } from './dto/create-item.dto';
import { UpdateItemDto, SPRINT_STATUSES, KANBAN_STATUSES } from './dto/update-item.dto';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { CreateStepDto, ITEM_STEP_TYPES } from './dto/create-step.dto';
import { UpdateStepDto } from './dto/update-step.dto';
import { BacklogGateway } from './backlog.gateway';

@Injectable()
export class BacklogService {
    private readonly logger = new Logger(BacklogService.name);

    constructor(
        @InjectRepository(Backlog) private backlogRepo: Repository<Backlog>,
        @InjectRepository(BacklogItem) private itemRepo: Repository<BacklogItem>,
        @InjectRepository(Sprint) private sprintRepo: Repository<Sprint>,
        @InjectRepository(ItemStep) private itemStepRepo: Repository<ItemStep>,
        private connection: Connection,
        private readonly gateway: BacklogGateway,
    ) { }

    // --- Backlog / Item / Sprint methods (kept as before) ---
    async createBacklog(dto: CreateBacklogDto) {
        const b = this.backlogRepo.create({ title: dto.title, description: dto.description });
        const saved = await this.backlogRepo.save(b);
        return saved;
    }

    async getBacklog(id: number) {
        const backlog = await this.backlogRepo.findOne({
            where: { id },
            relations: ['items', 'items.sprint', 'items.steps', 'sprints'],
        });
        if (!backlog) throw new NotFoundException('Backlog not found');

        if (backlog.items) backlog.items = backlog.items.filter(i => i.isOpen && i.isInBacklog);

        return backlog;
    }

    async createItem(dto: CreateItemDto) {
        const backlog = await this.backlogRepo.findOne({ where: { id: dto.backlogId } });
        if (!backlog) throw new NotFoundException('Backlog not found');

        if (!ITEM_TYPES.includes(dto.type as any)) {
            throw new BadRequestException('Invalid item type');
        }

        // CORREÇÃO: não acessar dto.status (não existe no CreateItemDto)
        const initialStatus = dto.type === 'KANBAN_ITEM' ? 'INSTALATION' : 'TODO';

        const item = this.itemRepo.create({
            title: dto.title,
            description: dto.description,
            type: dto.type,
            backlog: backlog,
            sprint: dto.sprintId ? ({ id: dto.sprintId } as any) : null,
            assigneeId: dto.assigneeId ?? null,
            priority: dto.priority,
            estimateHours: dto.estimateHours,
            isInBacklog: dto.isInBacklog ?? true,
            isInKanban: dto.isInKanban ?? false,
            isOpen: dto.isOpen ?? true,
            status: initialStatus,
        });

        const saved = await this.itemRepo.save(item);

        try {
            const payload = await this.buildRealtimePayload(dto.backlogId);
            this.gateway.broadcastBacklog(dto.backlogId, payload);
        } catch (err) {
            this.logger.warn('Could not broadcast backlog after createItem: ' + String(err));
        }

        return saved;
    }

    async getItem(id: number) {
        const item = await this.itemRepo.findOne({ where: { id }, relations: ['backlog', 'sprint', 'steps'] });
        if (!item) throw new NotFoundException('Item not found');
        if (!item.isOpen) throw new NotFoundException('Item is closed');
        return item;
    }

    async updateItem(id: number, dto: UpdateItemDto) {
        const item = await this.itemRepo.findOne({ where: { id }, relations: ['backlog', 'sprint'] });
        if (!item) throw new NotFoundException('Item not found');

        if (dto.status) {
            const ctx = (dto as any).context as 'kanban' | 'sprint' | undefined;

            let effectiveContext: 'kanban' | 'sprint';
            if (ctx === 'kanban' || ctx === 'sprint') {
                effectiveContext = ctx;
            } else if (dto.sprintId !== undefined && dto.sprintId !== null) {
                effectiveContext = 'sprint';
            } else if (item.sprint) {
                effectiveContext = 'sprint';
            } else if (item.type === 'KANBAN_ITEM') {
                effectiveContext = 'kanban';
            } else {
                effectiveContext = 'sprint';
            }

            if (effectiveContext === 'kanban') {
                if (!KANBAN_STATUSES.includes(dto.status as any)) {
                    throw new BadRequestException(`Invalid status for Kanban context. Allowed: ${KANBAN_STATUSES.join(',')}`);
                }
            } else {
                if (!SPRINT_STATUSES.includes(dto.status as any)) {
                    throw new BadRequestException(`Invalid status for Sprint context. Allowed: ${SPRINT_STATUSES.join(',')}`);
                }
            }
        }

        if (dto.title !== undefined) item.title = dto.title;
        if (dto.description !== undefined) item.description = dto.description;
        if (dto.status !== undefined) item.status = dto.status as any;
        if (dto.sprintId !== undefined) item.sprint = dto.sprintId ? ({ id: dto.sprintId } as any) : null;
        if (dto.assigneeId !== undefined) item.assigneeId = dto.assigneeId ?? null;
        if (dto.priority !== undefined) item.priority = dto.priority;
        if (dto.estimateHours !== undefined) item.estimateHours = dto.estimateHours;
        if (dto.isInBacklog !== undefined) item.isInBacklog = dto.isInBacklog;
        if (dto.isInKanban !== undefined) item.isInKanban = dto.isInKanban;
        if (dto.isOpen !== undefined) item.isOpen = dto.isOpen;

        const saved = await this.itemRepo.save(item);

        try {
            const backlogId = (saved.backlog && (saved.backlog as any).id) ? (saved.backlog as any).id : null;
            if (backlogId) {
                const payload = await this.buildRealtimePayload(backlogId);
                this.gateway.broadcastBacklog(backlogId, payload);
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
    // Steps (item child) - UPDATED to support new fields/types
    // -------------------------
    async createStep(itemId: number, dto: CreateStepDto) {
        // ensure item exists
        const item = await this.itemRepo.findOne({ where: { id: itemId }, relations: ['backlog'] });
        if (!item) throw new NotFoundException('Item not found');

        // basic validation: dto.type must be valid
        if (!Object.values(ITEM_STEP_TYPES).includes(dto.type as any)) {
            throw new BadRequestException('Invalid step type');
        }

        const step = this.itemStepRepo.create({
            item,
            type: dto.type as any,
            // CONTACT
            contactName: dto.type === ITEM_STEP_TYPES.CONTACT ? dto.contactName : null,
            contactPhone: dto.type === ITEM_STEP_TYPES.CONTACT ? dto.contactPhone : null,
            contactEmail: dto.type === ITEM_STEP_TYPES.CONTACT ? dto.contactEmail : null,
            // NOTES
            noteTitle: dto.type === ITEM_STEP_TYPES.NOTES ? dto.noteTitle : null,
            noteText: dto.type === ITEM_STEP_TYPES.NOTES ? dto.noteText : null,
            // TIMEWORKED
            timeWorkedName: dto.type === ITEM_STEP_TYPES.TIMEWORKED ? dto.timeWorkedName : null,
            timeWorkedMinutes: dto.type === ITEM_STEP_TYPES.TIMEWORKED ? dto.timeWorkedMinutes : null,
            // LINKS
            linksJson: dto.type === ITEM_STEP_TYPES.LINKS ? (dto.links ? JSON.stringify(dto.links) : null) : null,
            // AGEND
            agendaAt: dto.type === ITEM_STEP_TYPES.AGEND ? (dto.agendaAt ? new Date(dto.agendaAt) : null) : null,
        });

        const saved = await this.itemStepRepo.save(step);

        // broadcast backlog payload
        const backlogId = item.backlog?.id;
        if (backlogId) {
            const payload = await this.buildRealtimePayload(backlogId);
            this.gateway.broadcastBacklog(backlogId, payload);
        }

        // normalize before return
        return {
            ...saved,
            links: saved.linksJson ? JSON.parse(saved.linksJson) : [],
        };
    }

    async getItemSteps(itemId: number) {
        // ensure item exists
        const item = await this.itemRepo.findOne({ where: { id: itemId } });
        if (!item) throw new NotFoundException('Item not found');

        const steps = await this.itemStepRepo.find({
            where: { item: { id: itemId } as any },
            order: { createdAt: 'ASC' },
        });

        return steps.map(s => ({
            ...s,
            links: s.linksJson ? JSON.parse(s.linksJson) : [],
        }));
    }

    async updateStep(itemId: number, stepId: number, dto: UpdateStepDto) {
        const step = await this.itemStepRepo.findOne({ where: { id: stepId }, relations: ['item'] });
        if (!step || (step.item && step.item.id !== itemId)) throw new NotFoundException('Step not found for this item');

        // If type is changed, we should zero other fields (safer)
        if (dto.type && dto.type !== step.type) {
            step.type = dto.type as any;
            // zero all optional fields
            step.contactName = null;
            step.contactPhone = null;
            step.contactEmail = null;
            step.noteTitle = null;
            step.noteText = null;
            step.timeWorkedName = null;
            step.timeWorkedMinutes = null;
            step.linksJson = null;
            step.agendaAt = null;
        }

        // update fields according to provided dto
        if (dto.type === ITEM_STEP_TYPES.CONTACT || (!dto.type && step.type === ITEM_STEP_TYPES.CONTACT)) {
            if (dto.contactName !== undefined) step.contactName = dto.contactName;
            if (dto.contactPhone !== undefined) step.contactPhone = dto.contactPhone;
            if (dto.contactEmail !== undefined) step.contactEmail = dto.contactEmail;
        }

        if (dto.type === ITEM_STEP_TYPES.NOTES || (!dto.type && step.type === ITEM_STEP_TYPES.NOTES)) {
            if (dto.noteTitle !== undefined) step.noteTitle = dto.noteTitle;
            if (dto.noteText !== undefined) step.noteText = dto.noteText;
        }

        if (dto.type === ITEM_STEP_TYPES.TIMEWORKED || (!dto.type && step.type === ITEM_STEP_TYPES.TIMEWORKED)) {
            if (dto.timeWorkedName !== undefined) step.timeWorkedName = dto.timeWorkedName;
            if (dto.timeWorkedMinutes !== undefined) step.timeWorkedMinutes = dto.timeWorkedMinutes;
        }

        if (dto.type === ITEM_STEP_TYPES.LINKS || (!dto.type && step.type === ITEM_STEP_TYPES.LINKS)) {
            if (dto.links !== undefined) step.linksJson = dto.links ? JSON.stringify(dto.links) : null;
        }

        if (dto.type === ITEM_STEP_TYPES.AGEND || (!dto.type && step.type === ITEM_STEP_TYPES.AGEND)) {
            if (dto.agendaAt !== undefined) step.agendaAt = dto.agendaAt ? new Date(dto.agendaAt) : null;
        }

        const saved = await this.itemStepRepo.save(step);

        const backlogId = saved.item?.backlog?.id ?? (await this.itemRepo.findOne({ where: { id: itemId }, relations: ['backlog'] }))?.backlog?.id;
        if (backlogId) {
            const payload = await this.buildRealtimePayload(backlogId);
            this.gateway.broadcastBacklog(backlogId, payload);
        }

        return {
            ...saved,
            links: saved.linksJson ? JSON.parse(saved.linksJson) : [],
        };
    }

    async deleteStep(itemId: number, stepId: number) {
        const step = await this.itemStepRepo.findOne({ where: { id: stepId }, relations: ['item'] });
        if (!step || (step.item && step.item.id !== itemId)) throw new NotFoundException('Step not found for this item');

        const backlogId = step.item?.backlog?.id ?? (await this.itemRepo.findOne({ where: { id: itemId }, relations: ['backlog'] }))?.backlog?.id;

        await this.itemStepRepo.delete(stepId);

        if (backlogId) {
            const payload = await this.buildRealtimePayload(backlogId);
            this.gateway.broadcastBacklog(backlogId, payload);
        }

        return { ok: true };
    }

    // --- Sprint methods (kept) ---
    async createSprint(dto: CreateSprintDto) {
        const backlog = await this.backlogRepo.findOne({ where: { id: dto.backlogId } });
        if (!backlog) throw new NotFoundException('Backlog not found');

        const s = new Date(dto.startDate);
        if (isNaN(s.getTime())) throw new BadRequestException('startDate invalid');
        const end = new Date(s);
        end.setDate(s.getDate() + 27);

        if ((dto as any).isActive) {
            await this.connection.transaction(async manager => {
                await manager.update(Sprint, { backlog: { id: dto.backlogId } as any }, { isActive: false });
                const sprint = manager.create(Sprint, {
                    name: dto.name,
                    startDate: s.toISOString().slice(0, 10),
                    endDate: end.toISOString().slice(0, 10),
                    backlog: backlog,
                    isActive: true,
                });
                const saved = await manager.save(sprint);
                const payload = await this.buildRealtimePayload(dto.backlogId);
                this.gateway.broadcastBacklog(dto.backlogId, payload);
                return saved;
            });
            const last = await this.sprintRepo.findOne({ where: { backlog: { id: dto.backlogId } as any }, order: { id: 'DESC' } });
            return last;
        } else {
            const sprint = this.sprintRepo.create({
                name: dto.name,
                startDate: s.toISOString().slice(0, 10),
                endDate: end.toISOString().slice(0, 10),
                backlog: backlog,
                isActive: false,
            });
            const saved = await this.sprintRepo.save(sprint);
            try {
                const payload = await this.buildRealtimePayload(dto.backlogId);
                this.gateway.broadcastBacklog(dto.backlogId, payload);
            } catch (err) {
                this.logger.warn('Could not broadcast backlog after createSprint: ' + String(err));
            }
            return saved;
        }
    }

    async getSprintItems(sprintId: number) {
        const sprint = await this.sprintRepo.findOne({ where: { id: sprintId }, relations: ['backlog'] });
        if (!sprint) throw new NotFoundException('Sprint not found');

        const items = await this.itemRepo.find({
            where: { sprint: { id: sprintId } as any, isOpen: true },
            relations: ['backlog', 'sprint', 'steps'],
            order: { priority: 'DESC', id: 'ASC' },
        });
        return { sprint, items };
    }

    async listBacklogSprints(backlogId: number) {
        const backlog = await this.backlogRepo.findOne({ where: { id: backlogId } });
        if (!backlog) throw new NotFoundException('Backlog not found');

        const sprints = await this.sprintRepo.find({
            where: { backlog: { id: backlogId } as any },
            order: { startDate: 'DESC' },
        });

        return sprints.map(s => ({
            id: s.id,
            name: s.name,
            startDate: s.startDate,
            endDate: s.endDate,
            isActive: s.isActive,
        }));
    }

    async setActiveSprint(sprintId: number) {
        const sprint = await this.sprintRepo.findOne({ where: { id: sprintId }, relations: ['backlog'] });
        if (!sprint) throw new NotFoundException('Sprint not found');

        const backlogId = sprint.backlog?.id;
        if (!backlogId) throw new BadRequestException('Sprint has no backlog');

        await this.connection.transaction(async manager => {
            await manager.update(Sprint, { backlog: { id: backlogId } as any }, { isActive: false });
            await manager.update(Sprint, { id: sprintId }, { isActive: true });
        });

        try {
            const payload = await this.buildRealtimePayload(backlogId);
            this.gateway.broadcastBacklog(backlogId, payload);
        } catch (err) {
            this.logger.warn('Could not broadcast backlog after setActiveSprint: ' + String(err));
        }

        const updated = await this.sprintRepo.findOne({ where: { id: sprintId } });
        return {
            id: updated.id,
            name: updated.name,
            startDate: updated.startDate,
            endDate: updated.endDate,
            isActive: updated.isActive,
        };
    }

    // -------------------------
    // Real-time payload building (sprints_meta + active_sprint etc)
    // -------------------------
    async buildRealtimePayload(backlogId: number, opts?: { sprintId?: number | null }) {
        const kanban = await this.itemRepo.find({
            where: { backlog: { id: backlogId } as any, isInKanban: true, isOpen: true },
            relations: ['sprint', 'steps'],
            order: { priority: 'DESC', id: 'ASC' },
        });

        const backlogItems = await this.itemRepo.createQueryBuilder('b')
            .leftJoinAndSelect('b.sprint', 'sprint')
            .leftJoinAndSelect('b.steps', 'steps')
            .where('b.backlog_id = :backlogId', { backlogId })
            .andWhere('b.is_open = true')
            .andWhere('b.is_in_backlog = true')
            .orderBy('b.priority', 'DESC')
            .addOrderBy('b.id', 'ASC')
            .getMany();

        const sprintsAll = await this.sprintRepo.find({
            where: { backlog: { id: backlogId } as any },
            order: { startDate: 'DESC' },
        });
        const sprints_meta = sprintsAll.map(s => ({
            id: s.id,
            name: s.name,
            startDate: s.startDate,
            endDate: s.endDate,
            isActive: s.isActive,
        }));

        let activeSprint: Sprint | null = null;
        if (opts?.sprintId) {
            activeSprint = await this.sprintRepo.findOne({ where: { id: opts.sprintId, backlog: { id: backlogId } as any } });
        }
        if (!activeSprint) {
            activeSprint = await this.sprintRepo.findOne({ where: { backlog: { id: backlogId } as any, isActive: true } });
        }
        if (!activeSprint) {
            const today = new Date().toISOString().slice(0, 10);
            activeSprint = await this.sprintRepo.createQueryBuilder('s')
                .where('s.backlog_id = :backlogId', { backlogId })
                .andWhere('s.startDate <= :today AND s.endDate >= :today', { today })
                .getOne();
        }

        let activeSprintItems: BacklogItem[] = [];
        if (activeSprint) {
            activeSprintItems = await this.itemRepo.find({
                where: { backlog: { id: backlogId } as any, sprint: { id: activeSprint.id } as any, isOpen: true },
                relations: ['sprint', 'steps'],
                order: { priority: 'DESC', id: 'ASC' },
            });
        }

        const normalize = (item: any) => {
            if (item.steps && Array.isArray(item.steps)) {
                item.steps = item.steps.map((s: any) => ({
                    ...s,
                    links: s.linksJson ? JSON.parse(s.linksJson) : [],
                    agendaAt: s.agendaAt ? new Date(s.agendaAt).toISOString() : null,
                }));
            } else {
                item.steps = [];
            }
            return item;
        };

        return {
            backlogId,
            ts: new Date().toISOString(),
            kanban: kanban.map(normalize),
            sprints_meta,
            active_sprint: activeSprintItems.map(normalize),
            backlog: backlogItems.map(normalize),
        };
    }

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
