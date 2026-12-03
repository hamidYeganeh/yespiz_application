export function orderHref(reference: string, cancel = false) {
  const path = cancel ? "/cancel" : "";
  return `/orders/demo${path}?ref=${encodeURIComponent(reference)}`;
}
