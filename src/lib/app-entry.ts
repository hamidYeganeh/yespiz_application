import { Capacitor } from "@capacitor/core";

const entryKey = "yespiz-app-entered";
const memberKey = "yespiz.demo.signed-in";
let fallbackEntry: string | null = null;

function currentEntry() {
  try { return fallbackEntry ?? sessionStorage.getItem(entryKey); } catch { return fallbackEntry; }
}

export function rememberAppEntry(mode: "member" | "guest") {
  const entry = mode === "guest" ? "guest" : "1";
  // Only successful demo sign-ins persist. A saved profile alone does not
  // indicate an active session, since logout keeps the profile on disk.
  try {
    if (mode === "member") localStorage.setItem(memberKey, "1");
    else localStorage.removeItem(memberKey);
  } catch { /* Session-only mode when persistent storage is unavailable. */ }
  try {
    sessionStorage.setItem(entryKey, entry);
    fallbackEntry = null;
  } catch { fallbackEntry = entry; }
  window.dispatchEvent(new Event("yespiz-entry"));
}

export function resumeDemoMember() {
  if (isGuest()) return false;
  try {
    if (localStorage.getItem(memberKey) !== "1") return false;
  } catch { return false; }
  rememberAppEntry("member");
  return true;
}

export function isGuest() {
  const entry = currentEntry();
  if (entry || Capacitor.isNativePlatform()) return entry === "guest";
  // A direct web visit (including a shared product URL) starts in the
  // guest's tab unless a previous sign-in is still valid.
  try { return localStorage.getItem(memberKey) !== "1"; } catch { return true; }
}

// Keep browsing, basket and delivery data in the guest tab, separate from the demo account.
export function shoppingStorage() {
  return isGuest() ? sessionStorage : localStorage;
}

export function isNewAppEntry() {
  if (!Capacitor.isNativePlatform()) return false;
  const [navigation] = performance.getEntriesByType("navigation");
  if (navigation && new URL(navigation.name).pathname !== "/") return false;
  return !currentEntry();
}
