import Foundation
import UIKit

@objc(DeviceDiagnosticsModule)
class DeviceDiagnosticsModule: NSObject {
  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc
  func collectHardwareTelemetry(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async {
      let device = UIDevice.current
      device.isBatteryMonitoringEnabled = true

      let processInfo = ProcessInfo.processInfo
      let thermalLabel: String
      switch processInfo.thermalState {
      case .nominal: thermalLabel = "nominal"
      case .fair: thermalLabel = "fair"
      case .serious: thermalLabel = "serious"
      case .critical: thermalLabel = "critical"
      @unknown default: thermalLabel = "unknown"
      }

      let freeDiskBytes = (try? URL(fileURLWithPath: NSHomeDirectory())
        .resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey])
        .volumeAvailableCapacityForImportantUsage) ?? 0

      let payload: [String: Any] = [
        "platform": "ios",
        "model": device.model,
        "systemVersion": device.systemVersion,
        "batteryLevel": device.batteryLevel < 0 ? 1.0 : Double(device.batteryLevel),
        "isCharging": device.batteryState == .charging || device.batteryState == .full,
        "thermalState": thermalLabel,
        "totalMemoryBytes": processInfo.physicalMemory,
        "freeStorageBytes": freeDiskBytes,
        "uptimeSeconds": Int(processInfo.systemUptime)
      ]

      resolve(payload)
    }
  }
}
