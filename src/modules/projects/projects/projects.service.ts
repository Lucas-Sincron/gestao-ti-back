// src/modules/project/project.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ProjectEntity } from './entities/projects.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

@Injectable()
export class ProjectService {
    constructor(
        @InjectRepository(ProjectEntity)
        private projectsRepository: Repository<ProjectEntity>,
        private readonly eventEmitter: EventEmitter2,
    ) { }

    create(createProjectDto: CreateProjectDto) {
        return this.projectsRepository.save(createProjectDto);
    }

    // Mantive o findAll para backward compat, mas agora adicionamos findActive
    findAll() {
        return this.projectsRepository.find({ relations: ['client', 'client.contacts'] });
    }

    // Buscar somente os ativos (isActive = true)
    findActive() {
        return this.projectsRepository.find({
            where: { isActive: true },
            relations: ['client'],
        });
    }

    findOne(id: number) {
        return this.projectsRepository.findOne({ where: { id }, relations: ['client', 'client.contacts'] });
    }

    async update(id: number, updateProjectDto: UpdateProjectDto) {
        const updateResult = await this.projectsRepository.update(id, updateProjectDto);
        if (updateResult.affected > 0) {
            const updatedProject = await this.findOne(id);
            this.eventEmitter.emit('project.updated', updatedProject);
        }
        return updateResult;
    }

    remove(id: number) {
        return this.projectsRepository.delete(id);
    }
}
