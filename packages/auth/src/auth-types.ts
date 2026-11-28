import { PlatformError } from '@moonwitness/types';

export type Role = 'system' | 'superadmin' | 'user';

/** Raised for every credential/token failure; the message is safe to show to clients. */
export class AuthError extends PlatformError {
  readonly statusCode = 401;
  constructor(message = 'Invalid credentials') {
    super(message, { code: 'unauthorized' });
    this.httpStatus = 401;
  }
}

export class ConflictError extends PlatformError {
  readonly statusCode = 409;
  constructor(message = 'User already exists') {
    super(message, { code: 'concurrency_conflict' });
    this.httpStatus = 409;
  }
}

export interface RegisterInput {
  login: string;
  password: string;
  name?: string;
  email?: string;
}

export type SetupClaimInput = RegisterInput;

export interface RequestMeta {
  userAgent?: string;
}

export interface AuthSession {
  userId: number;
  login: string;
  role: Role;
  partnerId: number;
  refreshToken: string;
  /** ISO-8601 UTC. */
  refreshExpiresAt: string;
  /** Current token_version from user record. */
  tokenVersion: number;
}

export interface AuthServiceOptions {
  /** Refresh token lifetime in seconds. Defaults to 14 days. */
  refreshTtlSeconds?: number;
  /** Stable server-side key used to index opaque refresh tokens. */
  refreshTokenSecret: string;
}
