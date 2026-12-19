export interface BridgeTimingSample {
  method: string;
  durationMs: number;
  timestamp: number;
}

export interface PerfSummary {
  sampleCount: number;
  p50BridgeMs: number;
  p95BridgeMs: number;
  droppedFrameCount: number;
  frameBudgetMs: number;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.max(0, Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx]!;
}

/**
 * Tracks native bridge latency and 60fps UI frame budget violations (16.67ms).
 */
export class PerformanceDiagnosticsMonitor {
  private readonly bridgeSamples: BridgeTimingSample[] = [];
  private droppedFrameCount = 0;

  constructor(private readonly frameBudgetMs = 16.67) {}

  async measureBridgeCall<T>(method: string, fn: () => Promise<T>): Promise<T> {
    const started = performance.now();
    try {
      return await fn();
    } finally {
      this.bridgeSamples.push({
        method,
        durationMs: Number((performance.now() - started).toFixed(2)),
        timestamp: Date.now(),
      });
    }
  }

  recordFrameDuration(frameMs: number): void {
    if (frameMs > this.frameBudgetMs) {
      this.droppedFrameCount++;
    }
  }

  getSummary(): PerfSummary {
    const durations = this.bridgeSamples.map((s) => s.durationMs);
    return {
      sampleCount: durations.length,
      p50BridgeMs: percentile(durations, 50),
      p95BridgeMs: percentile(durations, 95),
      droppedFrameCount: this.droppedFrameCount,
      frameBudgetMs: this.frameBudgetMs,
    };
  }
}
