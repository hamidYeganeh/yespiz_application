export const order = {
  restaurant: "Burger Hut",
  image: "/menu/products/salamiPizza.webp",
  events: [
    { id: "order-cancelled", date: "2022-12-19T20:50", fresh: true },
    { id: "order-successful", date: "2022-12-19T20:49", fresh: true },
  ],
} as const;

export const updates = [
  { id: "new-services", date: "2022-12-14T10:52", fresh: false, category: "general" },
  { id: "card-connected", date: "2022-12-12T15:38", fresh: false, category: "account" },
  { id: "account-setup", date: "2022-12-12T14:27", fresh: false, category: "account" },
] as const;

export const notifications = [...order.events, ...updates] as const;
export type NotificationItem = typeof notifications[number];
