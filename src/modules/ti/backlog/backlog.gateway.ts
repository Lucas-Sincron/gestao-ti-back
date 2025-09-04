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
import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { BacklogService } from './backlog.service';

type SubscribePayload = { backlogId: number; view?: 'kanban' | 'sprint'; sprintId?: number | null };

@Injectable()
@WebSocketGateway({
    cors: { origin: '*' },
    namespace: '/backlog',
})
export class BacklogGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private logger = new Logger(BacklogGateway.name);

    @WebSocketServer()
    server: Server;

    constructor(
        @Inject(forwardRef(() => BacklogService))
        private readonly backlogService: BacklogService,
    ) { }

    afterInit(server: Server) {
        this.logger.log('BacklogGateway initialized');
    }

    async handleConnection(client: Socket) {
        this.logger.log(`Client connected: ${client.id}`);

        try {
            const q = client.handshake.query || {};
            const backlogIdRaw = q['backlogId'] ?? q['backlogid'] ?? q['b'];
            if (!backlogIdRaw) {
                return;
            }

            const backlogId = Number(backlogIdRaw);
            if (!backlogId || Number.isNaN(backlogId)) {
                client.emit('error', { message: 'invalid backlogId in handshake query' });
                return;
            }

            const viewRaw = (q['view'] as string) ?? undefined;
            const view = viewRaw === 'sprint' ? 'sprint' : 'kanban';
            const sprintIdRaw = q['sprintId'] ?? q['sprintid'] ?? q['s'];
            const sprintId = sprintIdRaw ? Number(sprintIdRaw) : undefined;

            const room = this.getRoomName(backlogId);
            await client.join(room);
            client.data.backlogSubscription = { backlogId, view, sprintId };

            try {
                // chama buildRealtimePayload que agora retorna o novo formato
                const payload = await this.backlogService.buildRealtimePayload(backlogId, {
                    sprintId: sprintId ?? null,
                });
                client.emit('backlog:items', payload);
                client.emit('subscribed', { backlogId, view, sprintId: sprintId ?? null });
            } catch (err) {
                this.logger.warn(`Failed to send initial backlog payload to ${client.id}: ${String(err)}`);
                client.emit('error', { message: 'could_not_load_backlog', detail: String(err) });
            }
        } catch (err) {
            this.logger.error('handleConnection error: ' + String(err));
            client.emit('error', { message: 'connection_error', detail: String(err) });
        }
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
        delete client.data.backlogSubscription;
    }

    @SubscribeMessage('subscribeBacklog')
    async handleSubscribe(
        @MessageBody() payload: SubscribePayload,
        @ConnectedSocket() client: Socket
    ) {
        if (!payload || !payload.backlogId) {
            client.emit('error', { message: 'backlogId required' });
            return;
        }

        const backlogId = Number(payload.backlogId);
        if (Number.isNaN(backlogId)) {
            client.emit('error', { message: 'backlogId must be numeric' });
            return;
        }

        const room = this.getRoomName(backlogId);
        await client.join(room);

        client.data.backlogSubscription = payload;

        try {
            const payloadData = await this.backlogService.buildRealtimePayload(backlogId, {
                sprintId: payload.sprintId ?? null,
            });
            client.emit('backlog:items', payloadData);
            client.emit('subscribed', { backlogId: backlogId });
        } catch (err) {
            this.logger.warn('subscribeBacklog failed to build payload: ' + String(err));
            client.emit('error', { message: 'could_not_load_backlog', detail: String(err) });
        }
    }

    @SubscribeMessage('unsubscribeBacklog')
    async handleUnsubscribe(@MessageBody() payload: { backlogId: number }, @ConnectedSocket() client: Socket) {
        if (payload?.backlogId) {
            client.leave(this.getRoomName(payload.backlogId));
            delete client.data.backlogSubscription;
            client.emit('unsubscribed', { backlogId: payload.backlogId });
        }
    }

    getRoomName(backlogId: number) {
        return `backlog:${backlogId}`;
    }

    broadcastBacklog(backlogId: number, payload: any) {
        const room = this.getRoomName(backlogId);
        if (!this.server) return;
        this.server.to(room).emit('backlog:items', payload);
    }

    emitToSocket(socketId: string, event: string, payload: any) {
        if (!this.server) return;
        this.server.to(socketId).emit(event, payload);
    }
}
