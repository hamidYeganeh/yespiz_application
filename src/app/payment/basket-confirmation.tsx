"use client";

import Image from "next/image";
import { sideImage } from "./sides";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useBasketContents } from "./basket-bar";
import "./basket-confirmation.css";

type Addition = { id: string; origin: DOMRect };

export function useBasketConfirmation(
  openBasket: () => void,
  presenting: boolean,
  scrollContainer?: RefObject<HTMLElement | null>,
) {
  const [addition, setAddition] = useState<Addition | null>(null);
  // Opening from the dock or a swipe also consumes the transient add tray.
  // Otherwise it lifts the dock a second time on a quick close.
  if (presenting && addition) setAddition(null);

  useEffect(() => {
    if (!addition) return;
    const timer = window.setTimeout(() => setAddition(null), 1500);
    return () => window.clearTimeout(timer);
  }, [addition]);

  const confirmAddition = useCallback((id: string, origin: DOMRect) => {
    setAddition({ id, origin });
  }, []);

  return {
    confirmAddition,
    confirmation: <AnimatePresence>
      {addition && <BasketConfirmation addition={addition} scrollContainer={scrollContainer} onOpen={() => {
        setAddition(null);
        openBasket();
      }} />}
    </AnimatePresence>,
  };
}

type ConfirmationProps = {
  addition: Addition;
  onOpen: () => void;
  scrollContainer?: RefObject<HTMLElement | null>;
};

function BasketConfirmation({ addition, onOpen, scrollContainer }: ConfirmationProps) {
  const t = useTranslations("Application.menu");
  const { lines, count } = useBasketContents();
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const tray = useRef<HTMLButtonElement>(null);
  const arrival = useRef<HTMLSpanElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const added = lines.find(line => line.key === addition.id) ?? lines.find(line => line.item?.id === addition.id);
  const others = lines.filter(line => line !== added);
  const visible = added ? [...others.slice(-3), added] : others.slice(-4);

  // Avoid rechecking the entire catalog on every mutation inside the basket.
  useLayoutEffect(() => {
    const page = tray.current?.parentElement;
    if (!page || !present) return;
    page.setAttribute("data-confirming", "");
    return () => page.removeAttribute("data-confirming");
  }, [present, count]);

  useLayoutEffect(() => {
    const page = tray.current?.parentElement;
    if (!page || reduced) return;
    const scroller = scrollContainer?.current;
    const target = scroller ?? window;
    // Scale around the visible part of a long list, including while it scrolls.
    function syncScroll() {
      page?.style.setProperty("--confirmation-scroll", `${Math.max(0, scroller?.scrollTop ?? window.scrollY)}px`);
    }
    syncScroll();
    target.addEventListener("scroll", syncScroll, { passive: true });
    return () => {
      target.removeEventListener("scroll", syncScroll);
      page.style.removeProperty("--confirmation-scroll");
    };
  }, [reduced, scrollContainer]);

  useLayoutEffect(() => {
    const target = arrival.current;
    if (!target || reduced || !present) return;
    const bounds = target.getBoundingClientRect();
    const { origin } = addition;
    const x = origin.left + origin.width / 2 - bounds.left - bounds.width / 2;
    const y = origin.top + origin.height / 2 - bounds.top - bounds.height / 2;
    const scale = Math.min(3.5, Math.max(1, origin.width / bounds.width));
    const flight = target.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0 },
      { opacity: 1, offset: .12 },
      { transform: `translate(${x * .15}px, ${y * .29}px) scale(.8)`, offset: .54 },
      { transform: "translateY(-16px) scale(.92)", offset: .76 },
      { transform: "none" },
    ], { duration: 580, easing: "cubic-bezier(.34, .03, .32, 1)" });
    const pulse = badge.current?.animate([
      { transform: "scale(1)" }, { transform: "scale(1.16)" }, { transform: "scale(1)" },
    ], { delay: 370, duration: 250, easing: "ease-out" });
    return () => {
      flight.cancel();
      pulse?.cancel();
    };
  }, [addition, reduced, present]);

  if (!count) return null;
  return (
    <motion.button ref={tray} type="button" className="basket-confirmation" data-active={present || undefined}
      aria-label={`${t("viewBasket")} · ${t("basketItems", { count })}`} aria-haspopup="dialog"
      onClick={onOpen} inert={!present} initial={false} exit={{ opacity: 0, transition: { delay: reduced ? 0 : .44, duration: 0 } }}>
      <span className="basket-confirmation-ground" aria-hidden="true" />
      <motion.span className="basket-confirmation-row" aria-hidden="true"
        exit={{ opacity: 0, y: reduced ? 0 : 20, transition: { duration: reduced ? 0 : .22, ease: "easeIn" } }}>
        <strong>{t("basket")}</strong>
        <span className="basket-confirmation-items">
          {visible.map(line => (
            <span className="basket-confirmation-item" key={line.key} ref={line === added ? arrival : undefined}>
              <Image src={line.item?.image ?? sideImage(line.custom?.id) ?? "/orders/pizza.webp"} width={120} height={120} alt="" />
            </span>
          ))}
        </span>
        <span className="basket-confirmation-count" ref={badge}>{count}</span>
      </motion.span>
    </motion.button>
  );
}
