# rn-native-diagnostics

A **React Native + TypeScript** cross-platform mobile diagnostics SDK and reference architecture featuring **native Swift (iOS) & Kotlin (Android) modules**, an **offline-first sync queue**, **deep linking / push notification routing**, **performance telemetry**, and **automated mobile CI/CD**.

## Architecture

- **Native iOS Module (Swift + ObjC Bridge)**: [`ios/DeviceDiagnosticsModule.swift`](ios/DeviceDiagnosticsModule.swift) & [`ios/DeviceDiagnosticsModule.m`](ios/DeviceDiagnosticsModule.m) — reads `UIDevice` battery state, `ProcessInfo` thermal state & physical memory, and `FileManager` free storage.
- **Native Android Module (Kotlin + ReactPackage)**: [`android/src/main/java/com/rndevdiagnostics/DeviceDiagnosticsModule.kt`](android/src/main/java/com/rndevdiagnostics/DeviceDiagnosticsModule.kt) — reads `BatteryManager`, `ActivityManager.MemoryInfo`, `StatFs`, and `PowerManager` thermal status.
- **Typed Bridge Wrapper**: [`src/native/DeviceDiagnosticsBridge.ts`](src/native/DeviceDiagnosticsBridge.ts) — validates native payloads with Zod schemas.
- **Offline-First Sync Queue**: [`src/sync/offlineQueue.ts`](src/sync/offlineQueue.ts) — idempotency deduplication, connectivity-aware flushing, and exponential backoff retries.
- **Deep Linking & Push Routing**: [`src/navigation/deepLinks.ts`](src/navigation/deepLinks.ts) — parses `diag://` custom schemes, universal links, and push notification payloads.
- **Performance Diagnostics Monitor**: [`src/diagnostics/perfMonitor.ts`](src/diagnostics/perfMonitor.ts) — tracks bridge call `p50`/`p95` latency and 60fps (`16.67ms`) dropped frames.
- **Mobile CI/CD**: [`.github/workflows/mobile-ci.yml`](.github/workflows/mobile-ci.yml) — TypeScript checks, Vitest suite, `swiftc -parse` syntax verification on macOS, and Android Kotlin module checks.

## Quickstart

```bash
npm install
npm run check   # Typecheck, Vitest unit tests, and tsup ESM build
```

## License

[MIT](LICENSE)
