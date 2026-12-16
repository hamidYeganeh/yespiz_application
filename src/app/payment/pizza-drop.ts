"use client";

import { playDockIcon } from "../components/dock-icon";

const flights = new WeakMap<HTMLElement, Animation>();

export function pizzaDropOrigin(trigger: HTMLElement) {
  const photo = trigger.closest(".menu-card, .home-feature-card, .dish, .home-order-card")
    ?.querySelector("[data-product-photo], .dish-photo, .home-order-photo");
  const photoBounds = photo?.getBoundingClientRect();
  return photoBounds && photoBounds.top >= 0 && photoBounds.bottom <= window.innerHeight
    ? photoBounds : trigger.getBoundingClientRect();
}

export function playPizzaDrop(image: string, from: HTMLElement | DOMRect) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const source = from instanceof HTMLElement ? pizzaDropOrigin(from) : from;
  const startX = source.x + source.width / 2;
  const startY = source.y + source.height / 2;

  requestAnimationFrame(() => {
    if (from instanceof HTMLElement && !from.isConnected) return;
    const box = document.querySelector<HTMLElement>(".feed-dock [data-pizza-box], .dish-purchase [data-pizza-box]");
    if (!box?.getClientRects().length) return;
    const bounds = box.getBoundingClientRect();
    const x = bounds.x + bounds.width / 2 - startX;
    const y = bounds.y + bounds.height / 2 - startY;

    flights.get(box)?.cancel();
    const slice = document.createElement("img");
    slice.className = "pizza-drop-slice";
    slice.src = image;
    slice.alt = "";
    slice.style.left = `${startX}px`;
    slice.style.top = `${startY}px`;
    document.body.append(slice);
    box.dataset.receiving = "";

    const flight = slice.animate([
      { transform: "translate(0, 0) rotate(-10deg) scale(1.45)", opacity: 0 },
      { transform: `translate(${x * .06}px, ${y * .08}px) rotate(-7deg) scale(1.2)`, opacity: 1, offset: .16 },
      { transform: `translate(${x * .59}px, ${y * .73 - 14}px) rotate(12deg) scale(.65)`, opacity: 1, offset: .68 },
      { transform: `translate(${x}px, ${y}px) rotate(24deg) scale(.15)`, opacity: 0 },
    ], { duration: 420, easing: "cubic-bezier(.33,.04,.5,1)", fill: "forwards" });
    flights.set(box, flight);

    void flight.finished.then(() => {
      if (!box.isConnected) return;
      playDockIcon(box);
      box.animate([{ scale: "1" }, { scale: "1.19" }, { scale: "1" }], { duration: 145, easing: "ease-out" });
    }, () => {}).finally(() => {
      slice.remove();
      if (flights.get(box) === flight) {
        flights.delete(box);
        delete box.dataset.receiving;
      }
    });
  });
}
