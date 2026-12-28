import jwt from 'jsonwebtoken';
import { Role } from '@phop-suwan/database';
import { ENV } from '../config/env';

export interface AccessTokenPayload {
  userId: string;
  username: string;
  role: Role;
  sessionId: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, ENV.JWT_ACCESS_SECRET, { expiresIn: ENV.ACCESS_TOKEN_EXPIRES_IN });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, ENV.JWT_ACCESS_SECRET) as AccessTokenPayload;
}
