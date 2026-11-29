import { randomBytes } from 'node:crypto';
import { hashPassword } from '@moonwitness/orm';
import { RefreshToken } from './refresh-token.js';
import {
  AuthError,
  ConflictError,
  type AuthServiceOptions,
  type AuthSession,
  type RegisterInput,
  type RequestMeta,
  type Role,
  type SetupClaimInput,
} from './auth-types.js';
import {
  changeAccountPassword,
  claimSuperadminAccount,
  loginAccount,
  makeTokenFingerprinter,
  refreshAuthSession,
  registerUserAccount,
  revokeTokenFamily,
  revokeUserTokens,
} from './service-helpers.js';

export {
  AuthError,
  ConflictError,
  type AuthServiceOptions,
  type AuthSession,
  type RegisterInput,
  type RequestMeta,
  type Role,
  type SetupClaimInput,
};

export function createAuthService(options: AuthServiceOptions) {
  const refreshTokenSecret = options.refreshTokenSecret;
  if (!refreshTokenSecret || refreshTokenSecret.length < 32) {
    throw new Error('refreshTokenSecret must be at least 32 characters');
  }
  const fingerprintToken = makeTokenFingerprinter(refreshTokenSecret);
  const ctx = {
    fingerprintToken,
    ttlMs: (options.refreshTtlSeconds ?? 14 * 24 * 60 * 60) * 1000,
    dummyHash: hashPassword(randomBytes(32).toString('base64url')),
  };

  return {
    fingerprintRefreshToken: fingerprintToken,
    /** Self-service sign-up. Always creates role 'user'; partner and user are atomic. */
    register: (input: RegisterInput, meta: RequestMeta = {}) =>
      registerUserAccount(ctx, input, meta),
    claimSuperadminSetup: (input: SetupClaimInput, meta: RequestMeta = {}) =>
      claimSuperadminAccount(ctx, input, meta),
    login: (login: string, password: string, meta: RequestMeta = {}) =>
      loginAccount(ctx, login, password, meta),
    /** Change credentials only after verifying the current secret, then revoke every session. */
    changePassword: (userId: number, currentPassword: string, newPassword: string) =>
      changeAccountPassword(userId, currentPassword, newPassword),
    /** Rotates the token. Presenting an already-used token revokes its whole family. */
    refresh: (token: string, meta: RequestMeta = {}) => refreshAuthSession(ctx, token, meta),
    /** Idempotent: unknown tokens are ignored so callers cannot probe token validity. */
    async logout(token: string): Promise<void> {
      const row = await RefreshToken.query().findOne({ token_hash: fingerprintToken(token) });
      if (row) await revokeTokenFamily(row.family);
    },
    revokeAllForUser: (userId: number) => revokeUserTokens(userId),
    /** Revokes every outstanding refresh session after a signing-secret incident. */
    async revokeAllSessions(): Promise<number> {
      return RefreshToken.query()
        .patch({ revoked: true, rotated_at: null, rotation_lease_until: null })
        .where({ revoked: false });
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
