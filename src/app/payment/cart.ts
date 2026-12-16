import { shoppingStorage } from "@/lib/app-entry";
import { maxBasketLines, maxLineQuantity } from "../../lib/basket-limits";
import { menu, drinks } from "@/shared/base-menu";

export type Basket = Record<string, number>;
export type BasketAddError = "quantity" | "lines" | "unavailable";
export const basketErrorKey = { quantity: "basketQuantityLimit", lines: "basketLineLimit", unavailable: "basketUnavailable" } as const;
export type ConfiguredLine = { key: string; id: string; name: string; quantity: number; unitPrice: number; extraCents?: number; size?: string; toppings: string[]; removed: string[] };
export const basketStorageKey = "yespiz-basket";
export const configuredBasketKey = "yespizz-basket-lines";

export function subscribeBasket(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("pageshow", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("pageshow", notify);
  };
}

export function readConfiguredBasket(): ConfiguredLine[] {
  try {
    const lines: unknown = JSON.parse(shoppingStorage().getItem(configuredBasketKey) ?? "[]");
    return Array.isArray(lines) ? lines.filter(line => line && typeof line.id === "string" && typeof line.key === "string"
      && typeof line.name === "string" && Number.isSafeInteger(line.unitPrice) && line.unitPrice >= 0
      && Number.isSafeInteger(line.quantity) && line.quantity > 0 && Array.isArray(line.toppings) && Array.isArray(line.removed)) : [];
  }
  catch { return []; }
}

export function saveConfiguredBasket(lines: ConfiguredLine[]) {
  shoppingStorage().setItem(configuredBasketKey, JSON.stringify(lines));
  window.dispatchEvent(new Event("storage"));
}

export function addConfiguredLine(line: Omit<ConfiguredLine, "key">, replaceKey?: string) {
  return addConfiguredLines([line], replaceKey);
}

export function addConfiguredLines(lines: Omit<ConfiguredLine, "key">[], replaceKey?: string) {
  const items = readConfiguredBasket();
  const originalLength = items.length;
  if (replaceKey) {
    const previous = items.findIndex(item => item.key === replaceKey);
    if (previous === -1) return "missing";
    items.splice(previous, 1);
  }
  if (!mergeConfiguredLines(items, lines)) return "limit";
  if (items.length > originalLength && countBasketLines(readBasket(), items) > maxBasketLines) return "line-limit";
  saveConfiguredBasket(items);
  return "saved";
}

export function configuredLineKey(line: Omit<ConfiguredLine, "key">) {
  return JSON.stringify([line.id, line.size, [...line.toppings].sort(), [...line.removed].sort()]);
}

function mergeConfiguredLines(items: ConfiguredLine[], lines: Omit<ConfiguredLine, "key">[]) {
  for (const line of lines) {
    const key = configuredLineKey(line);
    const index = items.findIndex(item => item.key === key);
    const quantity = (items[index]?.quantity ?? 0) + line.quantity;
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1 || quantity > maxLineQuantity) return false;
    if (index === -1) items.push({ ...line, key });
    else items[index] = { ...line, key, quantity };
  }
  return true;
}

export function countBasketLines(simple: Basket, configured: ConfiguredLine[]) {
  return Object.values(simple).filter(quantity => quantity > 0).length + configured.length;
}

export function readBasket(): Basket {
  try {
    const stored = JSON.parse(shoppingStorage().getItem(basketStorageKey) || "{}");
    return Object.fromEntries(
      menu.map(({ id }) => [
        id,
        Number.isSafeInteger(stored?.[id]) && stored[id] > 0 ? stored[id] : 0,
      ]),
    );
  } catch {
    return {};
  }
}

export function saveBasket(basket: Basket) {
  shoppingStorage().setItem(basketStorageKey, JSON.stringify(basket));
  window.dispatchEvent(new Event("storage"));
}

export function clearBasket() {
  shoppingStorage().removeItem(basketStorageKey);
  shoppingStorage().removeItem(configuredBasketKey);
  window.dispatchEvent(new Event("storage"));
}

export function setBasketItemQuantity(id: string, quantity: number): BasketAddError | null {
  if (!menu.some(item => item.id === id)) return "unavailable";
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > maxLineQuantity) return "quantity";
  const basket = readBasket();
  const previous = basket[id] ?? 0;
  if (quantity > previous) return addBasketItems({ [id]: quantity - previous });
  if (quantity === previous) return null;

  if (quantity > 0) basket[id] = quantity;
  else delete basket[id];
  try {
    saveBasket(basket);
    return null;
  } catch {
    return "unavailable";
  }
}

export function addBasketItems(items: Basket, additionalLines: ConfiguredLine[] = []): BasketAddError | null {
  const basket = readBasket();
  if (additionalLines.some(line => !menu.some(item => item.id === line.id) && !drinks.some(item => item.id === line.id))) return "unavailable";
  for (const [id, quantity] of Object.entries(items)) {
    if (!menu.some(item => item.id === id)) return "unavailable";
    const next = (basket[id] ?? 0) + quantity;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || next > maxLineQuantity) return "quantity";
    basket[id] = next;
  }
  const configured = readConfiguredBasket();
  if (!mergeConfiguredLines(configured, additionalLines)) return "quantity";
  if (countBasketLines(basket, configured) > maxBasketLines) return "lines";
  try {
    if (!additionalLines.length) {
      saveBasket(basket);
      return null;
    }

    const previous = shoppingStorage().getItem(basketStorageKey);
    shoppingStorage().setItem(basketStorageKey, JSON.stringify(basket));
    try {
      shoppingStorage().setItem(configuredBasketKey, JSON.stringify(configured));
    } catch (error) {
      if (previous === null) shoppingStorage().removeItem(basketStorageKey);
      else shoppingStorage().setItem(basketStorageKey, previous);
      throw error;
    }
  } catch {
    return "unavailable";
  }
  window.dispatchEvent(new Event("storage"));
  return null;
}
