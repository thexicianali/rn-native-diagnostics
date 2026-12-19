import { describe, expect, it, vi } from 'vitest';
import { PerformanceDiagnosticsMonitor } from '../src/diagnostics/perfMonitor.js';
import { DeviceDiagnosticsBridge } from '../src/native/DeviceDiagnosticsBridge.js';
import { parseDeepLink, resolvePushNotificationRoute } from '../src/navigation/deepLinks.js';
import { OfflineSyncQueue } from '../src/sync/offlineQueue.js';

describe('DeviceDiagnosticsBridge', () => {
  it('validates native hardware telemetry payloads via Zod', async () => {
    const bridge = new DeviceDiagnosticsBridge();
    const telemetry = await bridge.getHardwareTelemetry();
    expect(telemetry.platform).toBe('mock');
    expect(telemetry.batteryLevel).toBeGreaterThan(0);
    expect(telemetry.thermalState).toBe('nominal');
  });

  it('rejects malformed native payloads', async () => {
    const badBridge = new DeviceDiagnosticsBridge({
      async collectHardwareTelemetry() {
        return { platform: 'ios', batteryLevel: 99 };
      },
    });
    await expect(badBridge.getHardwareTelemetry()).rejects.toThrow();
  });
});

describe('OfflineSyncQueue', () => {
  it('deduplicates by idempotencyKey, holds while offline, and retries with backoff', async () => {
    const queue = new OfflineSyncQueue<{ score: number }>({
      maxAttempts: 3,
      baseBackoffMs: 100,
    });

    expect(queue.enqueue('item-1', 'idem-1', '/api/reports', { score: 98 })).toBe(true);
    expect(queue.enqueue('item-dup', 'idem-1', '/api/reports', { score: 98 })).toBe(false);
    expect(queue.size()).toBe(1);

    queue.setOnline(false);
    const offlineFlush = await queue.flush(async () => {});
    expect(offlineFlush).toEqual({ sent: 0, requeued: 1, dropped: 0 });

    queue.setOnline(true);
    const transport = vi
      .fn()
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValueOnce(undefined);

    const baseNow = Date.now() + 1000;
    const firstAttempt = await queue.flush(transport, baseNow);
    expect(firstAttempt).toEqual({ sent: 0, requeued: 1, dropped: 0 });

    const secondAttempt = await queue.flush(transport, baseNow + 200);
    expect(secondAttempt).toEqual({ sent: 1, requeued: 0, dropped: 0 });
    expect(queue.size()).toBe(0);
  });
});

describe('deepLinks & PerformanceDiagnosticsMonitor', () => {
  it('parses custom scheme, universal links, and push notification routes', () => {
    expect(parseDeepLink('diag://device/iphone-16-pro')).toEqual({
      screen: 'DeviceDetail',
      deviceId: 'iphone-16-pro',
    });

    expect(parseDeepLink('https://app.diagnostics.dev/report/run-42?metric=thermal')).toEqual({
      screen: 'DiagnosticReport',
      runId: 'run-42',
      highlightMetric: 'thermal',
    });

    expect(
      resolvePushNotificationRoute({
        title: 'Thermal Alert',
        body: 'Tap to inspect',
        data: { deepLink: 'diag://report/run-99' },
      }),
    ).toEqual({ screen: 'DiagnosticReport', runId: 'run-99', highlightMetric: undefined });
  });

  it('tracks bridge latency and 60fps dropped frames', async () => {
    const monitor = new PerformanceDiagnosticsMonitor(16.67);
    const bridge = new DeviceDiagnosticsBridge();

    await monitor.measureBridgeCall('collectHardwareTelemetry', () => bridge.getHardwareTelemetry());
    monitor.recordFrameDuration(12.5);
    monitor.recordFrameDuration(24.0);

    const summary = monitor.getSummary();
    expect(summary.sampleCount).toBe(1);
    expect(summary.droppedFrameCount).toBe(1);
  });
});
