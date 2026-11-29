export interface DurableObjectSqlLike {
  exec(sql: string, ...params: unknown[]): { toArray(): Array<Record<string, unknown>> };
}

export interface AgentCheckpoint {
  sessionId: string;
  stepIndex: number;
  planSummary: string;
  memoryState: Record<string, unknown>;
  updatedAt: string;
}

export interface CloudflareAgentLimits {
  maxCpuMs: number;
  safetyMarginMs: number;
}

export interface HibernatableWebSocketState {
  connectionId: string;
  companyId: number;
  userId: number;
  subscribedChannels: string[];
  lastActivityAt: string;
}

const DEFAULT_CPU_MS = 30_000;
const MAX_WRANGLER_CPU_MS = 300_000;
const DEFAULT_MARGIN_MS = 2_000;

/**
 * Experimental Durable Object + SQLite checkpoint & hibernation adapter (TASK-020).
 * Designed around Cloudflare Workers DO limits (30s default, up to 5m via limits.cpu_ms).
 */
export class CloudflareAgentAdapter {
  private readonly limits: CloudflareAgentLimits;
  private schemaReady = false;

  constructor(
    private readonly sql: DurableObjectSqlLike,
    limits: Partial<CloudflareAgentLimits> = {}
  ) {
    const requestedCpu = limits.maxCpuMs ?? DEFAULT_CPU_MS;
    if (
      !Number.isFinite(requestedCpu) ||
      requestedCpu < 1000 ||
      requestedCpu > MAX_WRANGLER_CPU_MS
    ) {
      throw new Error(`maxCpuMs must be between 1000 and ${MAX_WRANGLER_CPU_MS}`);
    }
    this.limits = {
      maxCpuMs: requestedCpu,
      safetyMarginMs: limits.safetyMarginMs ?? DEFAULT_MARGIN_MS,
    };
  }

  private ensureTable(): void {
    if (this.schemaReady) return;
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS agent_checkpoints ' +
        '(session_id TEXT PRIMARY KEY, step_index INTEGER, plan_summary TEXT, ' +
        'memory_json TEXT, updated_at TEXT)'
    );
    this.schemaReady = true;
  }

  saveCheckpoint(checkpoint: AgentCheckpoint): void {
    this.ensureTable();
    this.sql.exec(
      'INSERT OR REPLACE INTO agent_checkpoints ' +
        '(session_id, step_index, plan_summary, memory_json, updated_at) VALUES (?, ?, ?, ?, ?)',
      checkpoint.sessionId,
      checkpoint.stepIndex,
      checkpoint.planSummary,
      JSON.stringify(checkpoint.memoryState),
      checkpoint.updatedAt
    );
  }

  loadCheckpoint(sessionId: string): AgentCheckpoint | null {
    this.ensureTable();
    const selectSql =
      'SELECT session_id, step_index, plan_summary, memory_json, updated_at ' +
      'FROM agent_checkpoints WHERE session_id = ?';
    const rows = this.sql.exec(selectSql, sessionId).toArray();
    const row = rows[0];
    if (!row) return null;
    return {
      sessionId: String(row.session_id),
      stepIndex: Number(row.step_index),
      planSummary: String(row.plan_summary),
      memoryState: JSON.parse(String(row.memory_json)) as Record<string, unknown>,
      updatedAt: String(row.updated_at),
    };
  }

  shouldYieldForCpuBudget(elapsedCpuMs: number): boolean {
    const threshold = Math.max(0, this.limits.maxCpuMs - this.limits.safetyMarginMs);
    return elapsedCpuMs >= threshold;
  }

  serializeHibernationState(state: HibernatableWebSocketState): string {
    return JSON.stringify(state);
  }

  restoreHibernationState(raw: string): HibernatableWebSocketState {
    const parsed = JSON.parse(raw) as Partial<HibernatableWebSocketState>;
    if (
      !parsed.connectionId ||
      !Number.isSafeInteger(parsed.companyId) ||
      !Number.isSafeInteger(parsed.userId)
    ) {
      throw new Error('Invalid hibernatable WebSocket state');
    }
    return {
      connectionId: String(parsed.connectionId),
      companyId: Number(parsed.companyId),
      userId: Number(parsed.userId),
      subscribedChannels: Array.isArray(parsed.subscribedChannels)
        ? parsed.subscribedChannels.filter((c): c is string => typeof c === 'string')
        : [],
      lastActivityAt: String(parsed.lastActivityAt ?? new Date().toISOString()),
    };
  }
}
