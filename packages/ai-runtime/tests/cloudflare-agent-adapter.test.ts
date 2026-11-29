import { describe, expect, it } from 'vitest';
import {
  CloudflareAgentAdapter,
  type DurableObjectSqlLike,
} from '../src/cloudflare-agent-adapter.js';

function createInMemoryDoSql(): DurableObjectSqlLike {
  const rows = new Map<string, Record<string, unknown>>();
  return {
    exec(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT OR REPLACE')) {
        const [session_id, step_index, plan_summary, memory_json, updated_at] = params;
        rows.set(String(session_id), {
          session_id,
          step_index,
          plan_summary,
          memory_json,
          updated_at,
        });
        return { toArray: () => [] };
      }
      if (sql.startsWith('SELECT')) {
        const found = rows.get(String(params[0]));
        return { toArray: () => (found ? [found] : []) };
      }
      return { toArray: () => [] };
    },
  };
}

describe('CloudflareAgentAdapter (TASK-020 spike)', () => {
  it('persists checkpoints, enforces CPU yield margin, and roundtrips hibernation attachments', () => {
    const adapter = new CloudflareAgentAdapter(createInMemoryDoSql(), {
      maxCpuMs: 30_000,
      safetyMarginMs: 2_000,
    });
    adapter.saveCheckpoint({
      sessionId: 'sess-1',
      stepIndex: 3,
      planSummary: 'Verify sharia invoice schedule',
      memoryState: { companyId: 7, pendingTool: 'calculateMurabahahSchedule' },
      updatedAt: '2026-11-28T06:40:00Z',
    });

    const loaded = adapter.loadCheckpoint('sess-1');
    expect(loaded?.stepIndex).toBe(3);
    expect(loaded?.memoryState.companyId).toBe(7);
    expect(adapter.loadCheckpoint('missing')).toBeNull();

    expect(adapter.shouldYieldForCpuBudget(27_999)).toBe(false);
    expect(adapter.shouldYieldForCpuBudget(28_000)).toBe(true);

    const encoded = adapter.serializeHibernationState({
      connectionId: 'ws-9',
      companyId: 7,
      userId: 42,
      subscribedChannels: ['whatsapp.inbox'],
      lastActivityAt: '2026-11-28T06:40:00Z',
    });
    expect(adapter.restoreHibernationState(encoded).userId).toBe(42);
  });

  it('rejects CPU budgets exceeding Wrangler 5-minute ceiling', () => {
    expect(() => new CloudflareAgentAdapter(createInMemoryDoSql(), { maxCpuMs: 300_001 })).toThrow(
      '300000'
    );
  });
});
