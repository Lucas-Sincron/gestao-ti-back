import { Module } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { ClientsController } from './clients.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientEntity } from './entities/client.entity';
import { ClientContactEntity } from './entities/client-contact.entity';

import { ClientContactController } from './clientContact/client-contact.controller';
import { ClientContactService } from './clientContact/client-contact.service';

@Module({
  imports: [TypeOrmModule.forFeature([ClientEntity, ClientContactEntity])],
  controllers: [ClientsController, ClientContactController],
  providers: [ClientsService, ClientContactService],
  exports: [ClientsService, ClientContactService],
})
export class ClientsModule { }
