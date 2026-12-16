import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.yespiz.application.demo",
  appName: "Yespiz Demo",
  webDir: "out",
  backgroundColor: "#000000",
  loggingBehavior: "none",
  // Capacitor initially serves the root index for extensionless URLs.
  // Let AppEntry route from / so the document and its URL always agree.
  server: { appStartPath: "/" },
  plugins: {
    SystemBars: { style: "DARK", insetsHandling: "css", initialViewportFitValueHint: "cover" },
  },
};
export default config;
