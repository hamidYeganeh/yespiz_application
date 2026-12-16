// Includes imperative navigations and browser history as well as Next links.
export function onRouterTransitionStart(url: string) {
  window.dispatchEvent(new CustomEvent("yespiz-navigation", { detail: url }));
}
