// src/modules/project/project.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  OnGatewayConnection,
  ConnectedSocket, // adicionar
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectService } from './projects.service';
import { OnEvent } from '@nestjs/event-emitter';

@WebSocketGateway({
  cors: {
    origin: '*', // idealmente trocar por lista/reflexão como discutido antes
  },
  namespace: '/projects',
})
export class ProjectGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  constructor(private readonly projectService: ProjectService) { }

  // envia os projetos ativos quando um cliente conecta
  async handleConnection(client: Socket) {
    try {
      const activeProjects = await this.projectService.findActive();
      client.emit('initialProjects', activeProjects);
    } catch (err) {
      console.error('Erro ao buscar projetos ativos para novo cliente socket', err);
      client.emit('initialProjects', []); // fallback
    }
  }

  // -- novo: responde a subscribeProjects para envio sob demanda
  @SubscribeMessage('subscribeProjects')
  async handleSubscribeProjects(
    @MessageBody() data: any,
    @ConnectedSocket() client: Socket
  ) {
    try {
      const active = await this.projectService.findActive();
      client.emit('initialProjects', active);
    } catch (err) {
      console.error('Erro em subscribeProjects', err);
      client.emit('initialProjects', []); // fallback
    }
  }

  @SubscribeMessage('getProject')
  async handleGetProject(@MessageBody() data: { id: number }) {
    const project = await this.projectService.findOne(data.id);
    return project;
  }

  @SubscribeMessage('updateProject')
  async handleProjectUpdate(@MessageBody() data: { id: number; payload: UpdateProjectDto }) {
    const { id, payload } = data;
    await this.projectService.update(id, payload);
    // o service emitirá 'project.updated' após atualizar
  }

  @OnEvent('project.updated')
  handleProjectUpdated(project: any) {
    this.server.emit('projectUpdated', project);
  }
}
