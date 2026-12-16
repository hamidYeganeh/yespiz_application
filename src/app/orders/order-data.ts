import type { ConfiguredLine } from "../payment/cart";

export type OrderStatus = "active" | "completed" | "cancelled";

export const demoDuration = 120000;
export const milestones = [
  { at: 0, label: "received", icon: "chef-hat" },
  { at: .22, label: "pickedUp", icon: "shopping-bag" },
  { at: .35, label: "onWay", icon: "motorcycle" },
  { at: 1, label: "delivered", icon: "check-circle" },
] as const;

export type StoredOrder = {
  point?: { lat:number; lng:number };
  kitchenId?: string;
  paymentMethod?: string;
  stage?: string;
  scheduledAt?: string;
  reference: string;
  date: string;
  total: number;
  address: string;
  items?: Record<string, number>;
  configuredItems?: ConfiguredLine[];
  status?: OrderStatus;
  distance?: number;
};

function sample(reference: string, dish: string, status: OrderStatus): StoredOrder {
  return { reference, items: { [dish]: 3 }, status, total: 40, distance: 2.4, date: "", address: "" };
}

// Old receipts remain readable after retiring the original demo menu.
export const retiredNames: Record<string, string> = {
  "1": "American pizza", "3": "Classic Margherita", "4": "Double Pepperoni",
  "5": "Basil Margherita", "6": "Spicy Pepperoni",
};

export const sampleOrders = [
  sample("1", "21", "active"), sample("2", "2", "completed"), sample("3", "15", "completed"),
  sample("4", "21", "cancelled"), sample("5", "8", "cancelled"), sample("6", "16", "cancelled"),
];
