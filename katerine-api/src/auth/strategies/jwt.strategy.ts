import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Role } from '@prisma/client';
import { CurrentUserPayload } from '../decorators/current-user.decorator';

interface JwtPayload {
  sub: string;
  role: Role;
  companyId: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env['JWT_SECRET']!,
    });
  }

  validate(payload: JwtPayload): CurrentUserPayload {
    return {
      id: payload.sub,
      role: payload.role,
      companyId: payload.companyId,
    };
  }
}
