import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';

import { ClientEntity } from '../clients/entities/client.entity';
import { ProjectEntity } from './entities/projects.entity';
import { ProjectController } from './projects.controller';
import { ProjectService } from './projects.service';
import { ProjectGateway } from './projects.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProjectEntity, ClientEntity]),
    // EventEmitterModule já foi registrado no AppModule (forRoot),
    // então não é obrigatório importar aqui novamente.
  ],
  controllers: [ProjectController],
  providers: [ProjectService, ProjectGateway],
  exports: [ProjectService], // exporte se outros módulos precisarem do service
})
export class ProjectModule { }
