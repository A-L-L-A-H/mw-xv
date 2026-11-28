import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import type { Transaction } from 'objection';
import { verifyPassword, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@moonwitness/orm';
import {
  Company,
  ConfigParameter,
  Partner,
  User,
  assignDefaultCompanyMembership,
  assignDefaultUserGroup,
} from '@moonwitness/orm-base';
import { RefreshToken } from './refresh-token.js';
import {
  AuthError,
  ConflictError,
  type AuthSession,
  type RegisterInput,
  type RequestMeta,
  type Role,
  type SetupClaimInput,
} from './auth-types.js';

const REFRESH_REUSE_GRACE_MS = 5_000;

export interface SessionIssuerContext {
  fingerprintToken: (token: string) => string;
  ttlMs: number;
  dummyHash: Promise<string>;
}

/** Checks database-specific unique constraint violations across SQLite, Postgres, and MySQL. */
export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { name, code, nativeError } = error as {
    name?: string;
    code?: string;
    nativeError?: { code?: string };
  };
  const codes = [code, nativeError?.code];
  return (
    name === 'UniqueViolationError' ||
    codes.includes('23505') ||
    codes.includes('SQLITE_CONSTRAINT_UNIQUE') ||
    codes.includes('ER_DUP_ENTRY')
  );
}

/** Creates an HMAC-SHA256 fingerprint function for opaque refresh tokens. */
export function makeTokenFingerprinter(secret: string): (token: string) => string {
  return (token: string) =>
    createHmac('sha256', secret)
      .update('moonwitness.refresh-token.v1:')
      .update(token)
      .digest('hex');
}

/** Revokes every token in a refresh family. */
export async function revokeTokenFamily(family: string, trx?: Transaction): Promise<void> {
  await RefreshToken.query(trx)
    .patch({ revoked: true, rotated_at: null, rotation_lease_until: null })
    .where({ family });
}

/** Persists a new refresh token row and returns the issued AuthSession. */
export async function issueSession(
  ctx: SessionIssuerContext,
  user: { id: number; login: string; role: Role; partner_id: number; token_version: number },
  family: string,
  meta: RequestMeta,
  trx?: Transaction
): Promise<AuthSession> {
  const refreshToken = randomBytes(32).toString('base64url');
  const refreshExpiresAt = new Date(Date.now() + ctx.ttlMs).toISOString();
  await RefreshToken.query(trx).insert({
    user_id: user.id,
    token_hash: ctx.fingerprintToken(refreshToken),
    family,
    expires_at: refreshExpiresAt,
    user_agent: meta.userAgent?.slice(0, 255),
  });
  return {
    userId: user.id,
    login: user.login,
    role: user.role,
    partnerId: user.partner_id,
    refreshToken,
    refreshExpiresAt,
    tokenVersion: user.token_version,
  };
}

/** Self-service account registration with partner and default role assignment. */
export async function registerUserAccount(
  ctx: SessionIssuerContext,
  input: RegisterInput,
  meta: RequestMeta
): Promise<AuthSession> {
  if (await User.query().findOne({ login: input.login })) {
    throw new ConflictError('User already exists');
  }
  try {
    const user = await User.transaction(async (trx) => {
      const company = await Company.query(trx).where({ active: true }).orderBy('id', 'asc').first();
      if (!company) throw new Error('Registration is unavailable until a company is configured');
      const partner = await Partner.query(trx).insert({
        name: input.name?.trim() || input.login,
        email: input.email?.trim() || null,
        company_id: company.id,
      });
      const created = await User.query(trx).insert({
        login: input.login,
        password: input.password,
        partner_id: partner.id,
        role: 'user',
      });
      await assignDefaultUserGroup(created.id, trx);
      await assignDefaultCompanyMembership(created.id, trx);
      return created;
    });
    return issueSession(
      ctx,
      { ...user, token_version: user.token_version ?? 1 },
      randomUUID(),
      meta
    );
  } catch (error) {
    if (isUniqueViolation(error)) throw new ConflictError('Login or email already registered');
    throw error;
  }
}

function assertLength(value: string, label: string, min: number, max: number): void {
  if (value.length < min || value.length > max) {
    throw new RangeError(`${label} must be between ${min} and ${max} characters`);
  }
}

function validateSetupInput(input: SetupClaimInput): {
  login: string;
  name?: string;
  email?: string;
} {
  const login = input.login.trim();
  const name = input.name?.trim();
  const email = input.email?.trim();
  assertLength(login, 'Login', 3, 255);
  assertLength(input.password, 'Password', MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH);
  if (name !== undefined) assertLength(name, 'Name', 1, 255);
  if (email !== undefined) assertLength(email, 'Email', 3, 255);
  return { login, name, email };
}

async function finalizeSetupConfig(
  trx: Transaction,
  setupId?: number,
  setupVal?: string | null
): Promise<void> {
  if (setupId !== undefined) {
    await ConfigParameter.query(trx)
      .findById(setupId)
      .where({ value: setupVal ?? null })
      .patch({ value: 'true', value_type: 'boolean' });
    return;
  }
  await ConfigParameter.query(trx).insert({
    key: 'instance.setup_completed',
    value: 'true',
    value_type: 'boolean',
    company_id: null,
  });
}

async function claimSuperadminInTrx(
  ctx: SessionIssuerContext,
  input: SetupClaimInput,
  meta: RequestMeta,
  trx: Transaction
): Promise<AuthSession> {
  const { login, name, email } = validateSetupInput(input);
  const setup = await ConfigParameter.query(trx)
    .where({ key: 'instance.setup_completed', active: true })
    .whereNull('company_id')
    .orderBy('id', 'desc')
    .first();
  if (setup?.value === 'true') throw new ConflictError('Instance setup is already complete');
  const identity = trx('_orm_data')
    .select('record_id')
    .where({ id: 'base.user_superadmin', model: User.modelName });
  const user = await User.query(trx)
    .whereIn('id', identity)
    .where({ role: 'superadmin', active: true, password: null })
    .first();
  if (!user) throw new ConflictError('Superadmin setup is not available');
  const duplicate = await User.query(trx).findOne({ login }).whereNot({ id: user.id });
  if (duplicate) throw new ConflictError('Login already exists');
  const claimed = await User.query(trx)
    .where({ id: user.id, password: null, token_version: user.token_version })
    .patch({ login, password: input.password, token_version: user.token_version + 1 });
  if (claimed !== 1) throw new ConflictError('Superadmin setup is already complete');
  await Partner.query(trx)
    .findById(user.partner_id)
    .patch({ ...(name ? { name } : {}), ...(email ? { email } : {}) });
  await RefreshToken.query(trx)
    .patch({ revoked: true, rotated_at: null, rotation_lease_until: null })
    .where({ user_id: user.id });
  await finalizeSetupConfig(trx, setup?.id, setup?.value);
  return issueSession(
    ctx,
    {
      id: user.id,
      login,
      role: 'superadmin',
      partner_id: user.partner_id,
      token_version: user.token_version + 1,
    },
    randomUUID(),
    meta,
    trx
  );
}

/** One-time superadmin initialization claim during initial deployment. */
export async function claimSuperadminAccount(
  ctx: SessionIssuerContext,
  input: SetupClaimInput,
  meta: RequestMeta
): Promise<AuthSession> {
  validateSetupInput(input);
  try {
    return await User.transaction((trx) => claimSuperadminInTrx(ctx, input, meta, trx));
  } catch (error) {
    if (isUniqueViolation(error)) throw new ConflictError('Login or email already registered');
    throw error;
  }
}

async function resolveActiveUser(userId: number, family: string) {
  const user = await User.query().findById(userId).withGraphFetched('partner');
  if (!user || user.active === false || !user.partner || user.partner.active === false) {
    await revokeTokenFamily(family);
    throw new AuthError('Invalid refresh token');
  }
  return user;
}

async function resolveGracefulReuse(
  ctx: SessionIssuerContext,
  row: { user_id: number; family: string; rotation_lease_until?: string | null },
  meta: RequestMeta
): Promise<AuthSession | null> {
  const leaseUntil = Date.parse(row.rotation_lease_until ?? '');
  if (!Number.isFinite(leaseUntil) || leaseUntil < Date.now()) return null;
  while (Date.now() <= leaseUntil) {
    const successor = await RefreshToken.query()
      .where({ user_id: row.user_id, family: row.family, revoked: false })
      .orderBy('id', 'desc')
      .first();
    if (successor) {
      const user = await User.query().findById(row.user_id).withGraphFetched('partner');
      if (!user || user.active === false || !user.partner || user.partner.active === false) {
        throw new AuthError('Invalid refresh token');
      }
      return issueSession(ctx, user, row.family, meta);
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return null;
}

async function claimActiveRotation(row: { id: number; family: string }): Promise<void> {
  const rotatedAt = new Date().toISOString();
  const claimed = await RefreshToken.query()
    .patch({
      revoked: true,
      rotated_at: rotatedAt,
      rotation_lease_until: new Date(Date.now() + REFRESH_REUSE_GRACE_MS).toISOString(),
    })
    .where({ id: row.id, revoked: false });
  if (claimed !== 0) return;
  let latest = await RefreshToken.query().findById(row.id);
  for (let attempt = 0; latest?.rotated_at == null && attempt < 4; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 5 * (attempt + 1)));
    latest = await RefreshToken.query().findById(row.id);
  }
  if (!latest || Date.parse(latest.rotation_lease_until ?? '') < Date.now()) {
    await revokeTokenFamily(row.family);
    throw new AuthError('Invalid refresh token');
  }
}

/** Rotates an opaque refresh token, handling concurrent reuse grace windows safely. */
export async function refreshAuthSession(
  ctx: SessionIssuerContext,
  token: string,
  meta: RequestMeta
): Promise<AuthSession> {
  const row = await RefreshToken.query().findOne({ token_hash: ctx.fingerprintToken(token) });
  if (!row) throw new AuthError('Invalid refresh token');
  if (row.expires_at <= new Date().toISOString()) throw new AuthError('Refresh token expired');
  if (row.revoked) {
    const graceful = await resolveGracefulReuse(ctx, row, meta);
    if (graceful) return graceful;
    await revokeTokenFamily(row.family);
    throw new AuthError('Invalid refresh token');
  }
  await claimActiveRotation(row);
  const user = await resolveActiveUser(row.user_id, row.family);
  return issueSession(ctx, { ...user, token_version: user.token_version ?? 1 }, row.family, meta);
}

/** Verifies password in constant time and issues a fresh session. */
export async function loginAccount(
  ctx: SessionIssuerContext,
  login: string,
  password: string,
  meta: RequestMeta
): Promise<AuthSession> {
  const user = await User.query().findOne({ login }).withGraphFetched('partner');
  const active = Boolean(
    user && user.active !== false && user.partner && user.partner.active !== false
  );
  const stored = active ? user!.password : null;
  const valid = await verifyPassword(password, stored ?? (await ctx.dummyHash));
  if (!user || !stored || !valid) throw new AuthError();
  await RefreshToken.query()
    .delete()
    .where('user_id', user.id)
    .where('expires_at', '<', new Date().toISOString());
  return issueSession(ctx, { ...user, token_version: user.token_version ?? 1 }, randomUUID(), meta);
}

/** Revokes every refresh token owned by a user. */
export async function revokeUserTokens(userId: number): Promise<void> {
  await RefreshToken.query()
    .patch({ revoked: true, rotated_at: null, rotation_lease_until: null })
    .where({ user_id: userId });
}

/** Verifies current credentials, rotates password hash & token_version, and revokes sessions. */
export async function changeAccountPassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  assertLength(newPassword, 'New password', MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH);
  const user = await User.query().findById(userId);
  const valid =
    user && user.active !== false && (await verifyPassword(currentPassword, user.password));
  if (!user || !valid) throw new AuthError('Current password is incorrect');
  const changed = await User.query()
    .where({ id: userId, password: user.password })
    .patch({ password: newPassword, token_version: user.token_version + 1 });
  if (!changed) throw new AuthError('Current password is incorrect');
  await revokeUserTokens(userId);
}
