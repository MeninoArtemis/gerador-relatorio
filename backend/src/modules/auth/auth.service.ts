import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { resolveJwtSecret } from './jwt-secret.util';

const DUMMY_PASSWORD_HASH =
  '$2b$12$CwTycUXWue0Thq9StjUM0uJ8uX5aH7u0iS6p0K2mK0m9a7X6t4X8a';
const MIN_SESSION_TTL_SECONDS = 60;
const MAX_SESSION_TTL_SECONDS = 86_400;
const DEFAULT_SESSION_TTL_SECONDS = 3_600;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );
    if (!user || !user.isActive || !passwordMatches) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Invalid email or password.',
      );
    }

    const rawTtl = Number(this.configService.get('SESSION_TTL_SECONDS'));
    const ttlSeconds =
      Number.isFinite(rawTtl) && rawTtl > 0
        ? Math.min(MAX_SESSION_TTL_SECONDS, Math.max(MIN_SESSION_TTL_SECONDS, Math.floor(rawTtl)))
        : DEFAULT_SESSION_TTL_SECONDS;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        expiresAt,
      },
    });

    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, sid: session.id, email: user.email, role: user.role },
      {
        secret: resolveJwtSecret(this.configService),
        expiresIn: ttlSeconds,
        algorithm: 'HS256',
      },
    );

    return {
      accessToken,
      expiresAt,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async me(user: AuthenticatedUser) {
    const session = await this.prisma.userSession.findUnique({
      where: { id: user.sessionId },
    });

    if (!session) {
      throw new DomainException(
        HttpStatus.UNAUTHORIZED,
        'SESSION_EXPIRED',
        'Session expired. Please log in again.',
      );
    }

    return {
      user: {
        id: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      expiresAt: session.expiresAt,
    };
  }

  async logout(sessionId: string) {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Logged out successfully.' };
  }
}
