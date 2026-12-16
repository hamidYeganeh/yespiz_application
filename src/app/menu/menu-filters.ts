export const groups = {
  sort: ["recommended", "popularity", "rating"],
  cuisines: ["garden", "hot", "white", "meat", "seafood", "dessert", "beverages"],
} as const;

export type Group = keyof typeof groups;
export type Filters = {
  sort: string;
  promo: boolean;
  cuisines: string[];
};

export const defaults: Filters = {
  sort: "recommended", promo: false, cuisines: [],
};

export function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}
