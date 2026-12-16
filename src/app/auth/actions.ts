import { initialAccount } from "../profile/profile-data";
import type { Address } from "../profile/address-payment";
import { kitchenFor } from "../profile/delivery-area";

// Only simulate registration in this tab. Never store a password or a code.
const registeredKey = (email: string) => "yespiz.demo.registered." + email.trim().toLowerCase();

export function isDemoAccount(email: string) {
  if (email.trim().toLowerCase() === initialAccount.email.toLowerCase()) return true;
  try {
    const profile = JSON.parse(localStorage.getItem("yespiz.profile.account") ?? "null");
    return profile?.email?.trim().toLowerCase() === email.trim().toLowerCase() ||
      sessionStorage.getItem(registeredKey(email)) === "1";
  } catch { return false; }
}

export function needsPassword(email: string) {
  try {
    return localStorage.getItem("yespiz.profile.password-pending") === JSON.stringify(email.trim().toLowerCase());
  } catch { return false; }
}

export function registerDemoAccount(email: string, name: string, address: Address, phone: string) {
  if (!name.trim() || !email.trim() || !address.line.trim() || !kitchenFor(address.point)) throw new Error("Missing delivery details");
  // Registration can start from guest mode. Write only to the member profile.
  const saved: Address[] = JSON.parse(localStorage.getItem("yespiz.profile.addresses") ?? "[]");
  const values = {
    addresses: [address, ...saved],
    "delivery-address-id": address.id,
    account: { name: name.trim(), email: email.trim(), phone: phone.trim(), birth: "", gender: "unspecified", photo: "" },
    "profile-prompt-at": Date.now() + 10_000,
    "password-pending": email.trim().toLowerCase(),
    "password-reminder": true,
  };
  for (const [name, value] of Object.entries(values)) {
    const key = "yespiz.profile." + name;
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }
  try { sessionStorage.setItem(registeredKey(email), "1"); } catch { /* Storage is optional. */ }
}
export function validContactPhone(phone: string) {
  return /^\+[1-9]\d{6,14}$/.test(phone.replace(/[\s()-]/g, ""));
}
export const demoCode = "12345";
export async function verifyRecoveryCode(_email: string, code: string) { return { error: code === demoCode ? null : `Use the demo code ${demoCode}.` }; }
export async function resetVerifiedPassword(password: string, email: string) {
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (needsPassword(email)) {
    for (const key of ["yespiz.profile.password-pending", "yespiz.profile.password-reminder"]) {
      localStorage.removeItem(key);
      window.dispatchEvent(new StorageEvent("storage", { key }));
    }
  }
  return { error: null };
}
