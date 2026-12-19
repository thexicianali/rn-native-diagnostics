package com.rndevdiagnostics

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.Environment
import android.os.PowerManager
import android.os.StatFs
import android.os.SystemClock
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class DeviceDiagnosticsModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DeviceDiagnosticsModule"

  @ReactMethod
  fun collectHardwareTelemetry(promise: Promise) {
    try {
      val batteryIntent = reactContext.registerReceiver(
        null,
        IntentFilter(Intent.ACTION_BATTERY_CHANGED)
      )
      val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
      val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
      val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
      val batteryPct = if (level >= 0 && scale > 0) level.toDouble() / scale.toDouble() else 1.0
      val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
        status == BatteryManager.BATTERY_STATUS_FULL

      val activityManager =
        reactContext.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val memInfo = ActivityManager.MemoryInfo()
      activityManager.getMemoryInfo(memInfo)

      val stat = StatFs(Environment.getDataDirectory().path)
      val freeBytes = stat.availableBlocksLong * stat.blockSizeLong

      val powerManager = reactContext.getSystemService(Context.POWER_SERVICE) as PowerManager
      val thermalState = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        when (powerManager.currentThermalStatus) {
          PowerManager.THERMAL_STATUS_NONE -> "nominal"
          PowerManager.THERMAL_STATUS_LIGHT -> "fair"
          PowerManager.THERMAL_STATUS_MODERATE,
          PowerManager.THERMAL_STATUS_SEVERE -> "serious"
          PowerManager.THERMAL_STATUS_CRITICAL,
          PowerManager.THERMAL_STATUS_EMERGENCY,
          PowerManager.THERMAL_STATUS_SHUTDOWN -> "critical"
          else -> "unknown"
        }
      } else {
        "nominal"
      }

      val result = Arguments.createMap().apply {
        putString("platform", "android")
        putString("model", Build.MODEL)
        putString("systemVersion", Build.VERSION.RELEASE)
        putDouble("batteryLevel", batteryPct)
        putBoolean("isCharging", isCharging)
        putString("thermalState", thermalState)
        putDouble("totalMemoryBytes", memInfo.totalMem.toDouble())
        putDouble("freeStorageBytes", freeBytes.toDouble())
        putInt("uptimeSeconds", (SystemClock.elapsedRealtime() / 1000L).toInt())
      }

      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject("DIAGNOSTICS_ERROR", e.message, e)
    }
  }
}
