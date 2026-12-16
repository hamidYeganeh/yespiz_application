import { rmSync } from "node:fs";

// Capacitor copies the whole static export. Don't package a second copy of
// the Android installer inside the generated Android or iOS application.
const platform = process.env.CAPACITOR_PLATFORM_NAME;
if (platform === "android") {
  rmSync("android/app/src/main/assets/public/downloads/Yespiz-Demo-1.9.6.apk", { force: true });
} else if (platform === "ios") {
  rmSync("ios/App/App/public/downloads/Yespiz-Demo-1.9.6.apk", { force: true });
}
