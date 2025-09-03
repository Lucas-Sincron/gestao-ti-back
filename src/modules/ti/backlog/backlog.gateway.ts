import {
    WebSocketGateway,
    WebSocketServer,
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    SubscribeMessage,
    MessageBody,
    ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';

// payload types
type SubscribePayload = { backlogId: number; view?: 'kanban' | 'sprint'; sprintId?: number | null };

@Injectable()
@WebSocketGateway({
    cors: { origin: '*' }, // ajuste para seu front
    namespace: '/backlog', // opcional
})
export class BacklogGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private logger = new Logger(BacklogGateway.name);

    @WebSocketServer()
    server: Server;

    afterInit(server: Server) {
        this.logger.log('BacklogGateway initialized');
    }

    handleConnection(client: Socket) {
        this.logger.log(`Client connected: ${client.id}`);
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }

    /**
     * Cliente solicita subscrever um backlog
     * payload: { backlogId, view?: 'kanban'|'sprint', sprintId?: number|null }
     */
    @SubscribeMessage('subscribeBacklog')
    async handleSubscribe(
        @MessageBody() payload: SubscribePayload,
        @ConnectedSocket() client: Socket
    ) {
        if (!payload || !payload.backlogId) {
            client.emit('error', { message: 'backlogId required' });
            return;
        }

        const room = this.getRoomName(payload.backlogId);
        client.join(room);

        // opcional: armazenar meta info do socket (view/sprint) se quiser filtrar emissões
        client.data.backlogSubscription = payload;

        // respondemos com um evento pedindo os dados (o service/controller chamará gateway.broadcastBacklog)
        client.emit('subscribed', { backlogId: payload.backlogId });
    }

    @SubscribeMessage('unsubscribeBacklog')
    async handleUnsubscribe(@MessageBody() payload: { backlogId: number }, @ConnectedSocket() client: Socket) {
        if (payload?.backlogId) {
            client.leave(this.getRoomName(payload.backlogId));
            delete client.data.backlogSubscription;
            client.emit('unsubscribed', { backlogId: payload.backlogId });
        }
    }

    // utilitário para nome de room
    getRoomName(backlogId: number) {
        return `backlog:${backlogId}`;
    }

    /**
     * Broadcast genérico para todas as conexões na room.
     * payload deve ser o objeto com { kanban: [...], sprint: {...} }
     */
    broadcastBacklog(backlogId: number, payload: any) {
        const room = this.getRoomName(backlogId);
        if (!this.server) return;
        this.server.to(room).emit('backlog:items', payload);
    }

    /**
     * Emissão para socket específico (se precisar)
     */
    emitToSocket(socketId: string, event: string, payload: any) {
        if (!this.server) return;
        this.server.to(socketId).emit(event, payload);
    }
}
