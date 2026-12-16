// Use the full reference for routing and storage, and a compact number in the UI.
export function orderNumber(reference: string) {
  return /^FIT[\da-f]{8}-/i.test(reference) ? reference.slice(3, 11).toUpperCase() : reference;
}

export function orderHref(reference: string) {
  return `/orders/demo?ref=${encodeURIComponent(reference)}`;
}
