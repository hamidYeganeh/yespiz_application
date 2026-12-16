"use client";

import { motion, usePresence, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { FocusScope } from "react-aria";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { DishDetail } from "../menu/[id]/dish-detail";
import type { MenuItem } from "@/shared/base-menu";
import "./shopping-motion.css";

type PhotoFrame = { x: number; y: number; width: number; height: number };
const easing = [.2, .75, .24, 1] as const;

export function ProductPreview({ item, clip, photo, source, close }: {
  item: MenuItem;
  clip: string;
  photo: PhotoFrame | null;
  source?: HTMLElement | null;
  close: () => void;
}) {
  const surface = useRef<HTMLDivElement>(null);
  const [present, safeToRemove] = usePresence();
  // Popstate updates Motion's completion callback while the pizza is in flight.
  // Use the latest callback without restarting the animation on that render.
  const finishReturn = useEffectEvent(() => safeToRemove?.());
  const reduced = useReducedMotion();
  const [entered, setEntered] = useState(false);
  const t = useTranslations("Application.menu");

  useLayoutEffect(() => {
    const pizza = surface.current?.querySelector<HTMLElement>(".pantry-pizza");
    if (!pizza || !photo || reduced || !photo.width || !photo.height) return;

    // Move the real pizza from its card and let it settle into the tilted serving pose.
    const stage = pizza.parentElement!.getBoundingClientRect();
    const x = photo.x + photo.width / 2 - (stage.x + stage.width / 2);
    const y = photo.y + photo.height / 2 - (stage.y + stage.height / 2);
    const scale = Math.min(photo.width, photo.height) / pizza.offsetWidth;
    if (!Number.isFinite(scale)) return;
    const flight = pizza.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale}) rotateX(0deg) rotateZ(-42deg)` },
      { transform: getComputedStyle(pizza).transform },
    ], { duration: 650, easing: "cubic-bezier(.22,.74,.19,1)" });
    return () => flight.cancel();
  }, [item.image, photo, reduced]);

  useLayoutEffect(() => {
    if (present) return;
    const pizza = surface.current?.querySelector<HTMLElement>(".pantry-pizza");
    const stage = pizza?.parentElement;
    const target = source?.isConnected && source.getBoundingClientRect();
    if (reduced || !pizza || !stage || !source || !target || !target.width || !target.height ||
        target.bottom <= 0 || target.top >= innerHeight || target.right <= 0 || target.left >= innerWidth) {
      finishReturn();
      return;
    }

    // The sticky hero clips its contents. Carry the pizza above both screens
    // from its current tilt and scroll scale, even during an interrupted entrance.
    const frame = stage.getBoundingClientRect();
    const width = pizza.offsetWidth;
    const startScale = frame.width / stage.offsetWidth;
    const pose = getComputedStyle(pizza).transform;
    const angled = source instanceof HTMLImageElement && source.closest(".pizza-art") && !source.hasAttribute("data-overhead");
    const style = getComputedStyle(source);
    // Popular picks can be partway through their scroll-driven reveal.
    const matrix = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform);
    const size = Math.min(source.offsetWidth, source.offsetHeight) * Math.hypot(matrix.a, matrix.b);
    const rotation = Math.atan2(matrix.b, matrix.a);
    const dx = target.x + target.width / 2 - (frame.x + frame.width / 2);
    const dy = target.y + target.height / 2 - (frame.y + frame.height / 2);
    const endOpacity = Number(style.opacity);
    const carrier = document.createElement("div");
    carrier.className = "pizza-return";
    carrier.setAttribute("aria-hidden", "true");
    Object.assign(carrier.style, {
      width: `${width}px`,
      left: `${frame.x + (frame.width - width) / 2}px`,
      top: `${frame.y + (frame.height - width) / 2}px`,
      perspective: getComputedStyle(stage).perspective,
    });
    const copy = pizza.cloneNode(true) as HTMLElement;
    carrier.append(copy);
    const duration = 440;
    const timing = { duration, easing: "cubic-bezier(.24,.52,.23,1)", fill: "both" } as const;
    if (angled) {
      // Turn the tilted pizza into the diagonal silhouette of the Home artwork.
      // Both photos travel together, with the changeover during the turn.
      const artwork = new Image();
      artwork.alt = "";
      artwork.src = source.currentSrc;
      artwork.className = "pizza-return-art";
      carrier.append(artwork);
      artwork.animate([{ transform: "rotate(29deg)" }, { transform: "rotate(0deg)" }], timing);
      artwork.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 55, duration: 125, fill: "both" });
      copy.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 125, duration: 100, fill: "both" });
    } else {
      copy.querySelectorAll(".pantry-layer").forEach(layer =>
        layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 230, fill: "both" }));
    }

    document.body.append(carrier);
    pizza.style.visibility = "hidden";
    const flight = carrier.animate([
      { transform: `translate3d(0,0,0) scale(${startScale}) rotate(0rad)` },
      { transform: `translate3d(${dx}px,${dy}px,0) scale(${size / width}) rotate(${rotation}rad)` },
    ], timing);
    copy.animate([{ transform: pose }, {
      transform: angled ? "rotate(-29deg) scale(1.11, .84) rotate(-13deg)" : "none",
    }], timing);
    // At rest both layers now show the same photo. Reveal the card's own
    // shadows, gradient and overlapping controls before removing the carrier.
    const landing = source.animate([
      { opacity: 0 }, { opacity: 0, offset: .77 }, { opacity: endOpacity, offset: .88 }, { opacity: endOpacity },
    ], { duration, fill: "both" });
    carrier.animate([
      { opacity: 1 }, { opacity: endOpacity, offset: .8 }, { opacity: 0 },
    ], { duration, fill: "both" });
    flight.onfinish = () => finishReturn();
    return () => {
      flight.cancel();
      landing.cancel();
      carrier.remove();
      pizza.style.removeProperty("visibility");
    };
  }, [present, reduced, source]);

  return (
    <FocusScope contain={present} autoFocus restoreFocus>
      <motion.div ref={surface} className="catalog-product-preview" data-flight={photo ? "" : undefined}
        data-entering={!entered && !reduced ? "" : undefined} onAnimationComplete={() => setEntered(true)}
        role="dialog" inert={!present} aria-modal={present || undefined} aria-label={t(item.key)} data-lenis-prevent
        initial={reduced ? false : { clipPath: clip, opacity: .7 }}
        animate={{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }}
        exit={{ opacity: 0, scale: reduced ? 1 : .98, transition: { duration: reduced ? 0 : .245, ease: easing } }}
        transition={{ duration: reduced ? 0 : .36, ease: easing }}>
        <DishDetail item={item} presentation={{ close, scrollContainer: surface }} />
      </motion.div>
    </FocusScope>
  );
}
