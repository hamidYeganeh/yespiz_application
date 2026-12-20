"use client";

import { useSyncExternalStore } from "react";
import { ingredientLabels, menu } from "./base-menu";
import { defaults, validRules, type Recipes, type Rule } from "./recipe-rules";

const endpoint = process.env.NEXT_PUBLIC_YESPIZ_RECIPE_URL ||
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:7033/recipes" : "");
const storageKey = "yespiz.recipes.v1";
const initial: Recipes = Object.fromEntries(menu.map(item => [item.id, defaults(item)]));
type Snapshot = { recipes: Recipes; status: "loading" | "connected" | "local" | "offline" };
// Static exports and the first client render must agree. Resolve the data
// source only when React subscribes, even if the rules are stored locally.
const initialSnapshot: Snapshot = { recipes: initial, status: "loading" };
let current = initialSnapshot;
const listeners = new Set<() => void>();
let sequence = 0;

function publish(recipes: Recipes, status: Snapshot["status"]) {
  if (status === current.status && JSON.stringify(recipes) === JSON.stringify(current.recipes)) return;
  current = { recipes, status };
  listeners.forEach(fn => fn());
}

function readLocal(): Recipes {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (data && menu.every(item => validRules(item, data[item.id], ingredientLabels))) return data;
  } catch { /* Bundled menu is available offline. */ }
  return initial;
}

async function sync(edit?: { id: string; rules: Rule[]; previous: Rule[] }) {
  const request = ++sequence;
  if (!endpoint) {
    const recipes = { ...readLocal() };
    if (edit) {
      recipes[edit.id] = edit.rules;
      localStorage.setItem(storageKey, JSON.stringify(recipes));
    }
    publish(recipes, "local");
    return;
  }
  try {
    const response = await fetch(endpoint + (edit ? "/" + edit.id : ""), {
      method: edit ? "PUT" : "GET",
      headers: edit ? { "Content-Type": "application/json" } : undefined,
      body: edit ? JSON.stringify(edit) : undefined,
      signal: AbortSignal.timeout(4500),
    });
    if (response.status === 409) throw new Error("conflict");
    if (!response.ok) throw new Error("server");
    const recipes = await response.json();
    if (!menu.every(item => validRules(item, recipes[item.id], ingredientLabels))) throw new Error("invalid");
    if (request !== sequence && !edit) return;
    if (edit) sequence++;
    publish(recipes, "connected");
    try { localStorage.setItem(storageKey, JSON.stringify(recipes)); } catch { /* Cache is optional. */ }
  } catch (error) {
    if (edit) {
      void sync();
      throw error;
    }
    if (request === sequence) publish(readLocal(), "offline");
  }
}

function refresh() { if (!document.hidden) void sync(); }
function onStorage(event: StorageEvent) { if (event.key === storageKey) refresh(); }
let timer: number;
function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    void sync();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    if (endpoint) timer = window.setInterval(refresh, 15000);
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function useRecipes() {
  return useSyncExternalStore(subscribe, () => current, () => initialSnapshot);
}

export async function saveRules(id: string, rules: Rule[], previous: Rule[]) {
  const item = menu.find(entry => entry.id === id);
  if (!item || !validRules(item, rules, ingredientLabels)) throw new Error("invalid");
  await sync({ id, rules, previous });
}
