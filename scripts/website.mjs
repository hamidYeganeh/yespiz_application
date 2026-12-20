import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const command = process.argv[2];
if (command !== "dev" && command !== "build") throw new Error("Expected dev or build");
const args = command === "dev" ? ["dev", "-p", "7032"] : ["build"];
const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), ...args, ...process.argv.slice(3)], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_YESPIZ_TARGET: "website" },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
