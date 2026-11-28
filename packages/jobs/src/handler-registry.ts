export interface RegisteredJobEntry<TPayload = unknown, TResult = unknown> {
  name: string;
  version: number;
  parse: (payload: unknown) => TPayload;
  run: (payload: TPayload, context: TResult) => Promise<unknown>;
}

export type OutboxConsumerFn<TContext = unknown> = (
  payload: unknown,
  eventId: number,
  context: TContext
) => Promise<void>;

export class JobHandlerRegistry<TContext = unknown> {
  private readonly jobs = new Map<string, RegisteredJobEntry<unknown, TContext>>();
  private readonly outbox = new Map<string, OutboxConsumerFn<TContext>>();

  registerJob<TPayload>(handler: RegisteredJobEntry<TPayload, TContext>): () => void {
    if (!/^[a-z][a-z0-9_.-]{2,127}$/.test(handler.name)) {
      throw new Error(`Invalid job handler name: ${handler.name}`);
    }
    if (!Number.isInteger(handler.version) || handler.version < 1) {
      throw new Error(`Invalid job handler version: ${handler.name}`);
    }
    if (this.jobs.has(handler.name)) {
      throw new Error(`Job handler already registered: ${handler.name}`);
    }
    this.jobs.set(handler.name, handler as RegisteredJobEntry<unknown, TContext>);
    return () => {
      this.jobs.delete(handler.name);
    };
  }

  getJob(name: string): RegisteredJobEntry<unknown, TContext> | undefined {
    return this.jobs.get(name);
  }

  registerOutbox(eventType: string, consumer: OutboxConsumerFn<TContext>): () => void {
    if (!/^[a-z][a-z0-9_.-]{2,127}$/.test(eventType)) {
      throw new Error(`Invalid outbox event type: ${eventType}`);
    }
    if (this.outbox.has(eventType)) {
      throw new Error(`Outbox consumer already registered: ${eventType}`);
    }
    this.outbox.set(eventType, consumer);
    return () => {
      this.outbox.delete(eventType);
    };
  }

  getOutbox(eventType: string): OutboxConsumerFn<TContext> | undefined {
    return this.outbox.get(eventType);
  }

  clear(): void {
    this.jobs.clear();
    this.outbox.clear();
  }
}

export function createJobHandlerRegistry<TContext = unknown>(): JobHandlerRegistry<TContext> {
  return new JobHandlerRegistry<TContext>();
}
