#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(DeviceDiagnosticsModule, NSObject)

RCT_EXTERN_METHOD(collectHardwareTelemetry:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
