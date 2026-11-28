import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import rateLimitMiddleware from '../src/middleware/rate-limit.js';

describe('global rate limit middleware', () => {
  it('limits requests when configured with a small window', async () => {
    const previousMax = process.env.RATE_LIMIT_GLOBAL_MAX;
    const previousStore = process.env.RATE_LIMIT_STORE;
    process.env.RATE_LIMIT_GLOBAL_MAX = '1';
    process.env.RATE_LIMIT_STORE = 'memory';
    const app = Fastify();
    await app.register(rateLimitMiddleware);
    app.get('/health', async () => ({ ok: true }));
    expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(429);
    await app.close();
    if (previousMax === undefined) delete process.env.RATE_LIMIT_GLOBAL_MAX;
    else process.env.RATE_LIMIT_GLOBAL_MAX = previousMax;
    if (previousStore === undefined) delete process.env.RATE_LIMIT_STORE;
    else process.env.RATE_LIMIT_STORE = previousStore;
  });
});
