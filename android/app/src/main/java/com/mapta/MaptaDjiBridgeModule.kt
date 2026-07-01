package com.mapta

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableNativeMap

class MaptaDjiBridgeModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "MaptaDjiBridge"

  @ReactMethod
  fun getCapability(promise: Promise) {
    val result = WritableNativeMap()
    result.putString("controller", "RC-N3")
    result.putString("aircraft", "No aircraft connected")
    result.putString("sdkControl", "unknown")
    result.putString("missionUpload", "unknown")
    result.putString("notes", "DJI Mobile SDK is not installed in this build.")
    promise.resolve(result)
  }

  @ReactMethod
  fun uploadMission(waypoints: ReadableArray, promise: Promise) {
    promise.reject(
      "DJI_SDK_UNAVAILABLE",
      "Cannot upload ${waypoints.size()} waypoints until DJI Mobile SDK is integrated.",
    )
  }

  @ReactMethod
  fun startMission(missionId: String, promise: Promise) {
    promise.reject(
      "DJI_SDK_UNAVAILABLE",
      "Cannot start mission $missionId until DJI Mobile SDK is integrated.",
    )
  }

  @ReactMethod
  fun pauseMission(promise: Promise) {
    promise.reject(
      "DJI_SDK_UNAVAILABLE",
      "Cannot pause mission until DJI Mobile SDK is integrated.",
    )
  }

  @ReactMethod
  fun resumeMission(checkpoint: ReadableMap, promise: Promise) {
    promise.reject(
      "DJI_SDK_UNAVAILABLE",
      "Cannot resume mission until DJI Mobile SDK is integrated.",
    )
  }
}
