import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

import { AppEnvironment } from '../config/env.validation';
import { PrismaService } from '../database/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  it('rejects an incorrect password', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1',
          email: 'owner@example.com',
          passwordHash: await bcrypt.hash('CorrectPassword123!', 4),
          name: 'Owner',
          phone: null,
          status: UserStatus.ACTIVE,
        }),
      },
    } as unknown as PrismaService;
    const service = new AuthService(
      prisma,
      {} as JwtService,
      {} as ConfigService<AppEnvironment, true>,
    );

    await expect(
      service.login({ email: 'owner@example.com', password: 'WrongPassword123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('makes logout idempotent for an invalid token', async () => {
    const jwt = {
      verifyAsync: jest.fn().mockRejectedValue(new Error('invalid token')),
    } as unknown as JwtService;
    const config = {
      get: jest.fn().mockReturnValue('test-refresh-secret-at-least-32-characters'),
    } as unknown as ConfigService<AppEnvironment, true>;
    const service = new AuthService({} as PrismaService, jwt, config);

    await expect(
      service.logout({ refreshToken: 'invalid-refresh-token-value' }),
    ).resolves.toEqual({ success: true });
  });
});
