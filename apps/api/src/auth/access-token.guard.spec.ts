import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { AppEnvironment } from '../config/env.validation';
import { AccessTokenGuard } from './access-token.guard';

describe('AccessTokenGuard', () => {
  const config = {
    get: jest.fn().mockReturnValue('test-access-secret-at-least-32-characters'),
  } as unknown as ConfigService<AppEnvironment, true>;

  function contextFor(authorization?: string): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization } }),
      }),
    } as unknown as ExecutionContext;
  }

  it('attaches a valid access token payload', async () => {
    const jwt = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'user-1',
        email: 'owner@example.com',
        type: 'access',
      }),
    } as unknown as JwtService;
    const guard = new AccessTokenGuard(jwt, config);

    await expect(guard.canActivate(contextFor('Bearer valid-token'))).resolves.toBe(true);
  });

  it('rejects a request without a bearer token', async () => {
    const guard = new AccessTokenGuard({} as JwtService, config);

    await expect(guard.canActivate(contextFor())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a refresh token in the access token position', async () => {
    const jwt = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'user-1',
        email: 'owner@example.com',
        type: 'refresh',
      }),
    } as unknown as JwtService;
    const guard = new AccessTokenGuard(jwt, config);

    await expect(
      guard.canActivate(contextFor('Bearer refresh-token')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
