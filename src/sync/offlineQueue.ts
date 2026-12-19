export interface SyncQueueItem<TPayload = unknown> {
  id: string;
  idempotencyKey: string;
  endpoint: string;
  payload: TPayload;
  attempts: number;
  nextAttemptAt: number;
  createdAt: number;
}

export interface FlushResult {
  sent: number;
  requeued: number;
  dropped: number;
}

export type SyncTransport<TPayload> = (item: SyncQueueItem<TPayload>) => Promise<void>;

/**
 * Offline-first sync queue with idempotency deduplication, bounded retries, and exponential backoff.
 */
export class OfflineSyncQueue<TPayload = unknown> {
  private readonly items = new Map<string, SyncQueueItem<TPayload>>();
  private online = true;

  constructor(
    private readonly options: {
      maxAttempts?: number;
      baseBackoffMs?: number;
    } = {},
  ) {}

  setOnline(isOnline: boolean): void {
    this.online = isOnline;
  }

  isOnline(): boolean {
    return this.online;
  }

  size(): number {
    return this.items.size;
  }

  enqueue(id: string, idempotencyKey: string, endpoint: string, payload: TPayload): boolean {
    for (const existing of this.items.values()) {
      if (existing.idempotencyKey === idempotencyKey) {
        return false;
      }
    }
    const now = Date.now();
    this.items.set(id, {
      id,
      idempotencyKey,
      endpoint,
      payload,
      attempts: 0,
      nextAttemptAt: now,
      createdAt: now,
    });
    return true;
  }

  async flush(transport: SyncTransport<TPayload>, now = Date.now()): Promise<FlushResult> {
    if (!this.online) {
      return { sent: 0, requeued: this.items.size, dropped: 0 };
    }

    const maxAttempts = this.options.maxAttempts ?? 4;
    const baseBackoffMs = this.options.baseBackoffMs ?? 500;
    let sent = 0;
    let requeued = 0;
    let dropped = 0;

    for (const [id, item] of [...this.items.entries()]) {
      if (item.nextAttemptAt > now) {
        requeued++;
        continue;
      }

      try {
        await transport(item);
        this.items.delete(id);
        sent++;
      } catch {
        item.attempts++;
        if (item.attempts >= maxAttempts) {
          this.items.delete(id);
          dropped++;
        } else {
          item.nextAttemptAt = now + baseBackoffMs * 2 ** (item.attempts - 1);
          requeued++;
        }
      }
    }

    return { sent, requeued, dropped };
  }
}
