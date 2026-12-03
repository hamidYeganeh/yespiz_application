"use client";

import { useProfileValue } from "./profile-data";
import type { Address } from "./address-payment";

const demoAddresses: Address[] = [{ id: "demo", name: "Demo address", line: "1 Sample Street", city: "Amsterdam" }];

export function useAddresses() {
  const [items, update, ready] = useProfileValue("addresses", demoAddresses);
  async function save(address: Address) {
    update([...items.filter(item => item.id !== address.id), address]);
  }
  async function remove(id: string) {
    update(items.filter(item => item.id !== id));
  }
  return { items, save, remove, ready };
}
