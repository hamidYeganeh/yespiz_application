import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { menu, ingredientLabels } from "../src/shared/base-menu.ts";
import { defaults, validRules } from "../src/shared/recipe-rules.ts";

// Local demo service shared by the app and storefront. No public admin endpoint.
const file = join(process.env.YESPIZ_DATA_DIR || ".data", "recipes.json");
const overrides = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const catalog = Object.fromEntries(menu.map(item => {
  const rules = overrides[item.id] ?? defaults(item);
  if (!validRules(item, rules, ingredientLabels)) throw new Error("Invalid recipe " + item.id);
  return [item.id, rules];
}));
const origins = new Set(["http://localhost:7031", "http://localhost:7032",
  "http://127.0.0.1:7031", "http://127.0.0.1:7032"]);
const server = createServer(async (req, res) => {
  const send = (status, data) => {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(data));
  };
  const origin = req.headers.origin;
  if (!["127.0.0.1:7033", "localhost:7033"].includes(req.headers.host) ||
      (origin && !origins.has(origin))) return send(403, {});
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, PUT, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return send(204);
  if (req.method === "GET" && req.url === "/recipes") return send(200, catalog);
  const item = menu.find(entry => req.url === "/recipes/" + entry.id);
  if (!item || req.method !== "PUT") return send(404, {});
  if (!origin || req.headers["content-type"] !== "application/json") return send(403, {});
  let body = "";
  try {
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 16384) return send(413, {});
    }
    const { rules, previous } = JSON.parse(body);
    if (!validRules(item, rules, ingredientLabels)) return send(422, {});
    if (JSON.stringify(previous) !== JSON.stringify(catalog[item.id])) return send(409, {});
    const next = { ...overrides, [item.id]: rules };
    mkdirSync(process.env.YESPIZ_DATA_DIR || ".data", { recursive: true });
    writeFileSync(file + ".tmp", JSON.stringify(next, null, 2));
    renameSync(file + ".tmp", file);
    overrides[item.id] = catalog[item.id] = rules;
    send(200, catalog);
  } catch (error) {
    send(error instanceof SyntaxError ? 400 : 500, {});
  }
});
server.listen(7033, "127.0.0.1", () => console.log("Recipe service on http://127.0.0.1:7033/recipes"));
