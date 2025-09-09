import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { UsersService } from '../user/user.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(private usersService: UsersService, private config: ConfigService) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: config.get<string>('JWT_SECRET'),
        });
    }

    // payload: { sub, roles?, perms?, tv }
    async validate(payload: any) {
        // verify user exists and tokenVersion
        const user = await this.usersService.findById(payload.sub);
        if (!user) throw new UnauthorizedException('User not found');

        if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
            throw new UnauthorizedException('Token revoked');
        }

        // Ensure permissions and roles are present in the returned object.
        const roles = user.roles?.map(r => r.name) ?? [];
        const perms = user.roles?.flatMap(r => r.permissions?.map(p => p.code) ?? []) ?? [];

        return {
            sub: user.id,
            email: user.email,
            name: user.name,
            roles,
            perms,
            tv: user.tokenVersion,
            isActive: user.isActive,
        };
    }
}
