import {
  Controller, Post, Body, Get, Param, Put, Delete, HttpCode, ParseIntPipe
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BacklogService } from './backlog.service';
import { CreateBacklogDto } from './dto/create-backlog.dto';
import { CreateItemDto } from './dto/create-item.dto';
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
  @ApiOperation({ summary: 'Get backlog with items' })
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
  @ApiOperation({ summary: 'Get item with relations (backlog/sprint)' })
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

  // sprint endpoints
  @Post('sprints')
  @ApiOperation({ summary: 'Create sprint (28 days). Body: { name, startDate }' })
  async createSprint(@Body() body: CreateSprintDto) {
    return this.service.createSprint(body);
  }

  @Get('sprints/:id/items')
  @ApiOperation({ summary: 'Get sprint + items' })
  async getSprintItems(@Param('id', ParseIntPipe) id: number) {
    return this.service.getSprintItems(id);
  }
}
