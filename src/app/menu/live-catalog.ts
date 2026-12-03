"use client";

import { useEffect, useState } from "react";

export type LiveItem = { id: string; name?: string; price: number; available: boolean; image?: string; ingredients: string[]; allergens: string[];
  category?: string; rating: number; ratingCount: number;
  sizes: { id: string; price: number }[]; addOns: { id: string; name?: string; price: number }[]; removable: string[] };

export function catalogUnitPrice(item: LiveItem, size: string | undefined, toppings: string[]) {
  const base = item.sizes.find(option => option.id === size)?.price ?? item.price;
  return item.addOns.reduce((total, option) => total + (toppings.includes(option.id) ? option.price : 0), base);
}

export function catalogImage(item: LiveItem) {
  return item.image && /^\/menu\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:avif|jpe?g|png|webp)$/i.test(item.image)
    ? item.image : undefined;
}

export function useLiveCatalogState(_autoRefresh = false): { items: LiveItem[] | null; failed: boolean; retry: () => void } {
  return { items: null, failed: false, retry: () => {} };
}

export function useLiveCatalog() { return useLiveCatalogState().items; }
