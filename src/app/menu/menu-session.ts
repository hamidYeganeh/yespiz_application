import type { Filters } from "./menu-filters";

export type Screen = "list" | "search" | "results";
export type Taste = "" | "spicy" | "vegetarian";
type MenuView = { screen: Screen; query: string; typed: string; taste: Taste; filters: Filters };

export const menuViews = new Map<string, MenuView>();
export const menuScroll = new Map<string, number>();
const revisions = new Map<string, number>();

export function menuViewKey(search: string) {
  return `${revisions.get(search) ?? 0}:${search}`;
}

// Home shortcuts explicitly request a new list. The dock resumes the existing one.
export function resetMenuView(href: string) {
  const search = new URL(href, location.href).searchParams.toString();
  menuViews.delete(search);
  menuScroll.delete(search);
  revisions.set(search, (revisions.get(search) ?? 0) + 1);
}
