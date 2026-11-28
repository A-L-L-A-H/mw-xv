import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import securityHeadersPlugin from '../src/middleware/security-headers.js';

describe('security headers', () => {
  it('adds baseline browser security headers', async () => {
    const app = Fastify();
    await app.register(securityHeadersPlugin);
    app.get('/health', async () => ({ ok: true }));
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.headers).toEqual(expect.objectContaining({
      'content-security-policy': expect.stringContaining("default-src 'self'"),
      'x-frame-options': 'DENY',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    }));
    await app.close();
  });
});
