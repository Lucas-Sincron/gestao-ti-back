import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class PermissionsGuard implements CanActivate {
    constructor(private reflector: Reflector) { }

    canActivate(ctx: ExecutionContext) {
        const required = this.reflector.get<string[]>('permissions', ctx.getHandler());
        if (!required?.length) return true;

        const req = ctx.switchToHttp().getRequest();
        const user = req.user;
        if (!user) throw new ForbiddenException('Nao autenticado');

        const userPerms = new Set(user.perms ?? []);
        const ok = required.every(r => userPerms.has(r));
        if (!ok) throw new ForbiddenException('Voce nao tem permissao');
        return true;
    }
}
