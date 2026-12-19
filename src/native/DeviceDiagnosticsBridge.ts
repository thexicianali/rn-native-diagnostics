import { z } from 'zod';

export const HardwareTelemetrySchema = z.object({
  platform: z.enum(['ios', 'android', 'mock']),
  model: z.string(),
  systemVersion: z.string(),
  batteryLevel: z.number().min(0).max(1),
  isCharging: z.boolean(),
  thermalState: z.enum(['nominal', 'fair', 'serious', 'critical', 'unknown']),
  totalMemoryBytes: z.number().nonnegative(),
  freeStorageBytes: z.number().nonnegative(),
  uptimeSeconds: z.number().nonnegative(),
});

export type HardwareTelemetry = z.infer<typeof HardwareTelemetrySchema>;

export interface NativeDiagnosticsModuleSpec {
  collectHardwareTelemetry(): Promise<unknown>;
}

const DEFAULT_MOCK_NATIVE_MODULE: NativeDiagnosticsModuleSpec = {
  async collectHardwareTelemetry() {
    return {
      platform: 'mock',
      model: 'Simulator-x86_64',
      systemVersion: '18.0',
      batteryLevel: 0.87,
      isCharging: true,
      thermalState: 'nominal',
      totalMemoryBytes: 8 * 1024 * 1024 * 1024,
      freeStorageBytes: 64 * 1024 * 1024 * 1024,
      uptimeSeconds: 4200,
    };
  },
};

/**
 * Type-safe wrapper around the Swift/Kotlin DeviceDiagnosticsModule native bridge.
 */
export class DeviceDiagnosticsBridge {
  constructor(
    private readonly nativeModule: NativeDiagnosticsModuleSpec = DEFAULT_MOCK_NATIVE_MODULE,
  ) {}

  async getHardwareTelemetry(): Promise<HardwareTelemetry> {
    const raw = await this.nativeModule.collectHardwareTelemetry();
    return HardwareTelemetrySchema.parse(raw);
  }
}
