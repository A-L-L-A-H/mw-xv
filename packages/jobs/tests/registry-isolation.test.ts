import { describe, expect, it } from 'vitest';
import { createJobHandlerRegistry } from '../src/handler-registry.js';

describe('JobHandlerRegistry instance isolation (TASK-013)', () => {
  it('isolates registered job handlers and outbox consumers across instances', () => {
    const first = createJobHandlerRegistry();
    const second = createJobHandlerRegistry();

    const unregister = first.registerJob({
      name: 'billing.invoice.issue',
      version: 1,
      parse: (p) => p,
      run: async () => ({ ok: true }),
    });
    first.registerOutbox('billing.invoice.issued', async () => undefined);

    expect(first.getJob('billing.invoice.issue')).toBeDefined();
    expect(second.getJob('billing.invoice.issue')).toBeUndefined();
    expect(first.getOutbox('billing.invoice.issued')).toBeDefined();
    expect(second.getOutbox('billing.invoice.issued')).toBeUndefined();

    unregister();
    expect(first.getJob('billing.invoice.issue')).toBeUndefined();
  });
});
