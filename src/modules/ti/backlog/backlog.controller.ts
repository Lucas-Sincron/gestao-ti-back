import {
  Controller, Post, Body, Get, Param, Put, Delete, HttpCode, ParseIntPipe
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BacklogService } from './backlog.service';
import { CreateBacklogDto } from './dto/create-backlog.dto';
import { CreateItemDto } from './dto/create-item.dto';
import { CreateStepDto } from './dto/create-step.dto';
import { UpdateStepDto } from './dto/update-step.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { CreateSprintDto } from './dto/create-sprint.dto';

@ApiTags('backlog')
@Controller('backlogs')
export class BacklogController {
  constructor(private readonly service: BacklogService) { }

  @Post()
  @ApiOperation({ summary: 'Create a backlog' })
  @ApiResponse({ status: 201, description: 'Backlog created' })
  async createBacklog(@Body() dto: CreateBacklogDto) {
    return this.service.createBacklog(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get backlog with items and sprints' })
  async getBacklog(@Param('id', ParseIntPipe) id: number) {
    return this.service.getBacklog(id);
  }

  // items endpoints
  @Post('items')
  @ApiOperation({ summary: 'Create a backlog item (kanban / story / task)' })
  async createItem(@Body() dto: CreateItemDto) {
    return this.service.createItem(dto);
  }

  @Get('items/:id')
  @ApiOperation({ summary: 'Get item with relations (backlog/sprint/steps)' })
  async getItem(@Param('id', ParseIntPipe) id: number) {
    return this.service.getItem(id);
  }

  @Put('items/:id')
  @ApiOperation({ summary: 'Update item (status / assignee / sprint / etc.)' })
  async updateItem(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateItemDto) {
    return this.service.updateItem(id, dto);
  }

  @Delete('items/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete an item' })
  async deleteItem(@Param('id', ParseIntPipe) id: number) {
    await this.service.deleteItem(id);
    return;
  }

  // steps endpoints
  @Post('items/:id/steps')
  @ApiOperation({ summary: 'Create a step for an item' })
  async createStep(@Param('id', ParseIntPipe) id: number, @Body() dto: CreateStepDto) {
    return this.service.createStep(id, dto);
  }

  @Get('items/:id/steps')
  @ApiOperation({ summary: 'List steps for item' })
  async getItemSteps(@Param('id', ParseIntPipe) id: number) {
    return this.service.getItemSteps(id);
  }

  @Put('items/:id/steps/:stepId')
  @ApiOperation({ summary: 'Update a step' })
  async updateStep(
    @Param('id', ParseIntPipe) id: number,
    @Param('stepId', ParseIntPipe) stepId: number,
    @Body() dto: UpdateStepDto
  ) {
    return this.service.updateStep(id, stepId, dto);
  }

  @Delete('items/:id/steps/:stepId')
  @ApiOperation({ summary: 'Delete a step' })
  async deleteStep(
    @Param('id', ParseIntPipe) id: number,
    @Param('stepId', ParseIntPipe) stepId: number
  ) {
    return this.service.deleteStep(id, stepId);
  }

  // sprint endpoints
  @Post('sprints')
  @ApiOperation({ summary: 'Create sprint (28 days). Body: { name, startDate, backlogId, isActive? }' })
  async createSprint(@Body() body: CreateSprintDto) {
    return this.service.createSprint(body);
  }

  @Get('sprints/:id/items')
  @ApiOperation({ summary: 'Get sprint + items' })
  async getSprintItems(@Param('id', ParseIntPipe) id: number) {
    return this.service.getSprintItems(id);
  }

  // listar todas sprints de um backlog (meta)
  @Get(':id/sprints')
  @ApiOperation({ summary: 'List all sprints (meta) for a backlog' })
  async listBacklogSprints(@Param('id', ParseIntPipe) id: number) {
    return this.service.listBacklogSprints(id);
  }

  // Ativar sprint (desativa as outras do mesmo backlog)
  @Put('sprints/:id/activate')
  @ApiOperation({ summary: 'Activate a sprint (deactivate others of the same backlog)' })
  async activateSprint(@Param('id', ParseIntPipe) id: number) {
    return this.service.setActiveSprint(id);
  }
}
