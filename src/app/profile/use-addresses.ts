"use client";

import { useProfileValue } from "./profile-data";
import { useGuest } from "../components/guest-session";
import type { Address } from "./address-payment";
import { demoPoint } from "./delivery-area";

const demoAddresses: Address[] = [{ id: "demo", name: "Demo", line: "Tandelmarktgasse 1", city: "Wien", point: demoPoint }];

export function useAddresses() {
  const guest = useGuest();
  const [items, update, ready] = useProfileValue("addresses", guest ? [] : demoAddresses);
  async function save(address: Address) {
    const saved = { ...address, name: address.name.trim(), line: address.line.trim() };
    // Home and checkout use the first entry when no address is selected.
    update(current => current.some(item => item.id === saved.id)
      ? current.map(item => item.id === saved.id ? saved : item)
      : [...current, saved]);
  }
  async function remove(id: string) {
    update(current => current.filter(item => item.id !== id));
  }
  return { items, save, remove, ready };
}
