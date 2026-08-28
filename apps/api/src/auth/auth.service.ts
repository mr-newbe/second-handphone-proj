import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, User, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID, timingSafeEqual } from 'crypto';

import { AppEnvironment } from '../config/env.validation';
import { PrismaService } from '../database/prisma.service';
import { AccessTokenPayload, RefreshTokenPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshRecord: { id: string; tokenHash: string; expiresAt: Date };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService<AppEnvironment, true>,
  ) {}

  async register(dto: RegisterDto) {
    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email.trim().toLowerCase(),
          passwordHash: await bcrypt.hash(dto.password, 12),
          name: dto.name.trim(),
          phone: dto.phone?.trim(),
        },
      });
      return this.createSession(user);
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'EMAIL_ALREADY_REGISTERED',
          message: '이미 가입된 이메일입니다.',
        });
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (!user || user.status !== UserStatus.ACTIVE || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: '이메일 또는 비밀번호가 올바르지 않습니다.',
      });
    }
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.createSession(user);
  }

  async refresh(dto: RefreshTokenDto) {
    const payload = await this.verifyRefreshToken(dto.refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { id: payload.jti },
      include: { user: true },
    });
    const submittedHash = this.hashToken(dto.refreshToken);
    if (
      !stored || stored.revokedAt || stored.expiresAt <= new Date() ||
      stored.user.status !== UserStatus.ACTIVE ||
      !this.hashesMatch(stored.tokenHash, submittedHash)
    ) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh Token이 만료되었거나 폐기되었습니다.',
      });
    }

    const tokens = await this.generateTokenPair(stored.user);
    await this.prisma.$transaction([
      this.prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } }),
      this.prisma.refreshToken.create({ data: { ...tokens.refreshRecord, userId: stored.user.id } }),
    ]);
    return this.sessionResponse(stored.user, tokens);
  }

  async logout(dto: RefreshTokenDto): Promise<{ success: true }> {
    try {
      const payload = await this.verifyRefreshToken(dto.refreshToken);
      await this.prisma.refreshToken.updateMany({
        where: { id: payload.jti, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Idempotent logout does not reveal whether a token existed.
    }
    return { success: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, status: UserStatus.ACTIVE },
    });
    if (!user) throw new UnauthorizedException('User is inactive or no longer exists');
    return this.safeUser(user);
  }

  private async createSession(user: User) {
    const tokens = await this.generateTokenPair(user);
    await this.prisma.refreshToken.create({ data: { ...tokens.refreshRecord, userId: user.id } });
    return this.sessionResponse(user, tokens);
  }

  private async generateTokenPair(user: User): Promise<TokenPair> {
    const accessTtl = this.config.get('JWT_ACCESS_TTL_SECONDS', { infer: true });
    const refreshTtl = this.config.get('JWT_REFRESH_TTL_SECONDS', { infer: true });
    const refreshId = randomUUID();
    const accessPayload: AccessTokenPayload = { sub: user.id, email: user.email, type: 'access' };
    const refreshPayload = { sub: user.id, email: user.email, type: 'refresh' as const };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
        expiresIn: accessTtl,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
        expiresIn: refreshTtl,
        jwtid: refreshId,
      }),
    ]);
    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn: accessTtl,
      refreshRecord: {
        id: refreshId,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    };
  }

  private async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.config.get('JWT_REFRESH_SECRET', { infer: true }),
      });
      if (payload.type !== 'refresh' || !payload.jti) throw new Error();
      return payload;
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh Token이 올바르지 않습니다.',
      });
    }
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private hashesMatch(first: string, second: string): boolean {
    return timingSafeEqual(Buffer.from(first, 'hex'), Buffer.from(second, 'hex'));
  }

  private safeUser(user: User) {
    return { id: user.id, email: user.email, name: user.name, phone: user.phone, status: user.status };
  }

  private sessionResponse(user: User, tokens: TokenPair) {
    return {
      user: this.safeUser(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessTokenExpiresIn: tokens.accessTokenExpiresIn,
    };
  }
}
