import { Injectable, BadRequestException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../user/entity/user.entity';
import { RefreshToken } from './entity/refresh-token.entity';
import { UsersService } from '../user/user.service';

import { Response } from 'express';
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_COOKIE, REFRESH_TOKEN_EXPIRES_DAYS } from './constants/constants';

@Injectable()
export class AuthService {
    constructor(
        private jwtService: JwtService,
        private config: ConfigService,
        private usersService: UsersService,
        @InjectRepository(RefreshToken) private refreshRepo: Repository<RefreshToken>,
        @InjectRepository(User) private userRepo: Repository<User>,
    ) { }

    // Register new user (optionally assign roles by ids)
    async register(data: { email: string; name: string; password: string; roleIds?: number[] }) {
        const exists = await this.usersService.findByEmail(data.email);
        if (exists) throw new BadRequestException('Email already in use');

        const hashed = await bcrypt.hash(data.password, 10);
        const user = this.userRepo.create({ email: data.email, name: data.name, password: hashed, isActive: true });

        if (data.roleIds && data.roleIds.length > 0) {
            // UsersService does not expose roleRepo; we use userRepo manager to load roles via relation if needed.
            const roles = await this.userRepo.manager.getRepository('Role').find({ where: { id: In(data.roleIds) } });
            // typescript note: ensure Role entity is registered in TypeORM entities
            // if some role not found, filter and throw
            if ((roles as any).length !== data.roleIds.length) throw new BadRequestException('One or more roles not found');
            (user as any).roles = roles;
        }

        return this.userRepo.save(user);
    }

    // Validate user credentials
    async validateUser(email: string, password: string) {
        const user = await this.usersService.findByEmail(email);
        if (!user) return null;
        const ok = await bcrypt.compare(password, user.password);
        if (!ok) return null;
        if (!user.isActive) throw new ForbiddenException('User inactive');
        return user;
    }

    // Create access token (short lived)
    signAccessToken(user: User) {
        const roles = user.roles?.map(r => r.name) ?? [];
        const perms = user.roles?.flatMap(r => r.permissions?.map(p => p.code) ?? []) ?? [];
        const payload = { sub: user.id, roles, perms, tv: user.tokenVersion ?? 0 };
        return this.jwtService.sign(payload, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
    }

    // Create refresh token and persist jti
    async createRefreshTokenForUser(user: User) {
        const jti = uuidv4();
        const refreshSecret = this.config.get<string>('JWT_REFRESH_SECRET') || this.config.get<string>('JWT_SECRET');
        const expiresInSec = REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60;
        const expiresAt = new Date(Date.now() + expiresInSec * 1000);

        const token = this.jwtService.sign({ sub: user.id, tv: user.tokenVersion ?? 0, jti }, { secret: refreshSecret, expiresIn: `${REFRESH_TOKEN_EXPIRES_DAYS}d` });

        const record = this.refreshRepo.create({ jti, user: user as any, expiresAt, revoked: false });
        await this.refreshRepo.save(record);

        return token;
    }

    // Login flow: validate, sign tokens, set cookie
    async login(email: string, password: string, res: Response) {
        const user = await this.validateUser(email, password);
        if (!user) throw new UnauthorizedException('Invalid credentials');

        const accessToken = this.signAccessToken(user);
        const refreshToken = await this.createRefreshTokenForUser(user);

        const cookieOptions = this.getRefreshCookieOptions();
        res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, cookieOptions);

        return { accessToken };
    }

    // Refresh flow: rotate refresh token
    async refresh(req: any, res: Response) {
        const cookie = req.cookies?.[REFRESH_TOKEN_COOKIE];
        if (!cookie) throw new UnauthorizedException('Refresh token not found');

        const refreshSecret = this.config.get<string>('JWT_REFRESH_SECRET') || this.config.get<string>('JWT_SECRET');

        let payload: any;
        try {
            payload = this.jwtService.verify(cookie, { secret: refreshSecret });
        } catch (e) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const { sub: userId, jti, tv } = payload;
        // check record exists and not revoked
        const record = await this.refreshRepo.findOne({ where: { jti }, relations: ['user'] });
        if (!record || record.revoked) {
            // possible reuse/attack: revoke all tokens for user
            if (record?.user) await this.revokeAllRefreshTokensForUser(record.user.id);
            throw new UnauthorizedException('Refresh token revoked or not found');
        }

        // check expiry (jwt verify already checks but double-check DB expiry)
        if (record.expiresAt < new Date()) {
            record.revoked = true;
            await this.refreshRepo.save(record);
            throw new UnauthorizedException('Refresh token expired');
        }

        const user = await this.usersService.findById(record.user.id);
        if (!user) throw new UnauthorizedException();

        // check tokenVersion
        if ((user.tokenVersion ?? 0) !== tv) {
            // revoke this record and reject
            record.revoked = true;
            await this.refreshRepo.save(record);
            throw new UnauthorizedException('Token revoked by server');
        }

        // rotation: revoke old record and create new refresh token record
        record.revoked = true;
        await this.refreshRepo.save(record);

        const newRefreshToken = await this.createRefreshTokenForUser(user);
        const newAccess = this.signAccessToken(user);

        res.cookie(REFRESH_TOKEN_COOKIE, newRefreshToken, this.getRefreshCookieOptions());
        return { accessToken: newAccess };
    }

    // Logout: revoke all refresh tokens for user and clear cookie
    async logout(req: any, res: Response) {
        const userId = req.user?.sub;
        if (userId) {
            await this.revokeAllRefreshTokensForUser(userId);
            // increment tokenVersion to invalidate access tokens already issued
            await this.usersService.incrementTokenVersion(userId);
        }
        res.clearCookie(REFRESH_TOKEN_COOKIE);
        return { ok: true };
    }

    // helper: revoke all refresh tokens for a user
    async revokeAllRefreshTokensForUser(userId: number) {
        await this.refreshRepo.update({ user: { id: userId } as any }, { revoked: true });
    }

    // helper to produce cookie options
    getRefreshCookieOptions() {
        const isProd = this.config.get<string>('NODE_ENV') === 'production';
        return {
            httpOnly: true,
            secure: isProd,
            sameSite: 'lax' as const,
            path: '/',
            maxAge: REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
        };
    }
}
