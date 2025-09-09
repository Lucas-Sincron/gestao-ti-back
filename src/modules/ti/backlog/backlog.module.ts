import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BacklogService } from './backlog.service';
import { BacklogController } from './backlog.controller';
import { BacklogGateway } from './backlog.gateway';
import { Backlog } from './entities/backlog.entity';
import { BacklogItem } from './entities/backlog-item.entity';
import { Sprint } from './entities/sprint.entity';
import { ItemStep } from './entities/item-step.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Backlog, BacklogItem, Sprint, ItemStep])],
  providers: [BacklogService, BacklogGateway],
  controllers: [BacklogController],
  exports: [BacklogService],
})
export class BacklogModule { }
