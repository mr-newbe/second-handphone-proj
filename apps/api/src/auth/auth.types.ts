import { Request } from 'express';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  email: string;
  type: 'refresh';
  jti: string;
}

export interface AuthenticatedRequest extends Request {
  user: AccessTokenPayload;
}
