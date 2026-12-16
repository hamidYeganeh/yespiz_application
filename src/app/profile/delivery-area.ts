import { viennaBounds } from "../orders/[orderId]/vienna-route";

export type Point = { lat: number; lng: number };
export const demoPoint: Point = { lat: 48.2175, lng: 16.3802 };

// Local fixtures for the offline Vienna map. Production dispatch belongs to the server.
const kitchens = [
  { id: "demo-1010", name: "Innere Stadt", lat: 48.20934, lng: 16.37108 },
  { id: "demo-1020", name: "Leopoldstadt", lat: 48.226, lng: 16.393 },
  { id: "demo-1030", name: "Landstraße", lat: 48.204, lng: 16.39 },
];

export function kitchenFor(point?: Point, assignedId?: string) {
  const [[south, west], [north, east]] = viennaBounds;
  if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng) ||
      point.lat < south || point.lat > north || point.lng < west || point.lng > east) return;
  const assigned = assignedId && kitchens.find(k => k.id === assignedId);
  if (assigned) return assigned;
  // Compare local distances in degrees, correcting longitude for latitude.
  const factor = Math.cos(point.lat * Math.PI / 180);
  const distance = (k: Point) => Math.hypot(k.lat - point.lat, (k.lng - point.lng) * factor);
  return kitchens.reduce((nearest, k) => distance(k) < distance(nearest) ? k : nearest);
}
