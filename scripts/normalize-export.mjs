import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";

// Next's static router requests dotted segment filenames. On Windows the
// exporter can write the same segments inside __next.* directories instead.
const output = process.argv[2] === "out-web" ? "out-web" : "out";
for (const file of readdirSync(output, { recursive: true })) {
  if (!file.endsWith(".txt")) continue;
  const parts = file.split(sep);
  const start = parts.findIndex(part => part.startsWith("__next."));
  if (start < 0 || start === parts.length - 1) continue;
  const target = join(output, ...parts.slice(0, start), parts.slice(start).join("."));
  if (!existsSync(target)) copyFileSync(join(output, file), target);
}
