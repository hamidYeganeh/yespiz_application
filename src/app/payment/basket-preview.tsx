"use client";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from "@capacitor/core";
import { useTheme } from "next-themes";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { SlidingTabList } from "@/components/ui/sliding-tabs";
import { Tabs } from "@heroui/react";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import { BasketLine } from "./basket-line";
import { EmptyArt } from "../components/empty-art";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { FocusScope } from "react-aria";
import { useLayoutEffect, useRef, useState } from "react";
import { useBasketContents } from "./basket-bar";
import type { BasketSwipe, BasketView } from "../(tabs)/use-basket-slide";
import type { OrderStatus } from "../orders/order-data";
import { OrdersFeed } from "../orders/orders-feed";
import { CancelOrderSheet } from "../orders/[orderId]/cancel/cancel-order";
import { OrderReviewSheet } from "../orders/review/review-form";
import "./basket-preview.css";

export function BasketPreview({ close, open, parked, swipe, view, onViewChange }: {
  close: () => void;
  open: boolean;
  parked: boolean;
  swipe: BasketSwipe;
  view: BasketView;
  onViewChange: (view: BasketView) => void;
}) {
  const t = useTranslations("Application.menu");
  const home = useTranslations("Application.home");
  const checkout = useTranslations("Application.checkout");
  const format = useFormatter();
  const [initialParams] = useState(() => new URLSearchParams(
    typeof window !== "undefined" && /^\/orders\/?$/.test(location.pathname) ? location.search : ""));
  const [sheet, setSheet] = useState<{ type: "cancel" | "review"; id: string } | null>(() => {
    const cancel = initialParams.get("cancel");
    const review = initialParams.get("review");
    if (cancel) return { type: "cancel", id: cancel };
    return review ? { type: "review", id: review } : null;
  });
  const status = initialParams.get("tab");
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(
    status === "completed" || status === "cancelled" ? status : "active");
  const isBasket = view === "basket";
  const views = [["basket", t("basket")], ["orders", home("orders")]] as const;
  const { lines, count, subtotal, ready } = useBasketContents();
  const closeButton = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const { resolvedTheme } = useTheme();
  useLayoutEffect(() => {
    if (!open || Capacitor.getPlatform() !== "android") return;
    const dark = resolvedTheme !== "light";
    const bar = SystemBarType.NavigationBar;
    void SystemBars.setStyle({ bar, style: SystemBarsStyle.Dark });
    return () => {
      void SystemBars.setStyle({ bar, style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
    };
  }, [open, resolvedTheme]);
  useLayoutEffect(() => {
    if (!open) return;
    const url = new URL(location.href);
    if (/^\/orders\/?$/.test(url.pathname) && (url.searchParams.has("cancel") || url.searchParams.has("review"))) {
      url.searchParams.delete("cancel");
      url.searchParams.delete("review");
      window.history.replaceState(null, "", url);
    }
    if (!document.querySelector("dialog[open]")) closeButton.current?.focus({ preventScroll: true });
  }, [open]);
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const update = () => element.toggleAttribute("data-scrollable", element.scrollHeight > element.clientHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [lines, view]);
  const money = (value: number) => format.number(value, { style: "currency", currency: "EUR" });

  function changeOrderStatus(status: OrderStatus) {
    setOrderStatus(status);
    if (!/^\/orders\/?$/.test(location.pathname)) return;
    const url = new URL(location.href);
    if (status === "active") url.searchParams.delete("tab");
    else url.searchParams.set("tab", status);
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <button type="button" className="catalog-basket-backdrop" hidden={parked} aria-label={t("returnToBrowsing")} tabIndex={-1}
        disabled={!open} data-lenis-prevent {...swipe} onClick={event => {
          swipe.onClick(event);
          if (!event.defaultPrevented) close();
        }} />
      <FocusScope contain={open} restoreFocus={!parked}>
        <section className="catalog-basket-preview" data-parked={parked || undefined} data-sheet-surface="" role="dialog" aria-modal={open || undefined} aria-label={isBasket ? t("basket") : home("orders")} data-lenis-prevent inert={!open}
          {...swipe}
          onPointerDown={event => {
            if (!(event.target as Element).closest("dialog, a, button, .rct, [role='tab'], [data-scrollable], .catalog-basket-orders")) swipe.onPointerDown(event);
          }}>
          <header className="catalog-basket-header">
            <div className="catalog-basket-handle" aria-hidden="true"><ChevronDown size={18} /></div>
            {!parked && <AnimatedTitle as="h2">{isBasket ? t("basket") : home("orders")}</AnimatedTitle>}
          </header>
          <Tabs className="catalog-basket-tabs" selectedKey={view} onSelectionChange={key => onViewChange(key as BasketView)}>
            <SlidingTabList value={view} label={t("basket")} items={views} className="catalog-basket-tab-list"
              panelClassName={isBasket ? "catalog-basket-items" : "orders-feed catalog-basket-orders"}>
              {isBasket ? <>
                {!ready ? <LoadingSkeleton /> : count > 0 ? <ul ref={list} className="catalog-basket-lines">
                  {lines.map(line => <BasketLine key={line.key} line={line} editable />)}
                </ul> : <div className="catalog-basket-empty">
                  <EmptyArt name="basket" />
                  <p>{t("empty")}</p>
                  <Link href="/menu/" onNavigate={() => close()}>{checkout("menu")}</Link>
                </div>}
                {count > 0 && <footer className="catalog-basket-footer">
                  <div aria-live="polite"><span>{checkout("subtotal")} · {t("basketItems", {count})}</span><strong>{money(subtotal)}</strong></div>
                  <Link className="primary-action" href="/payment/?extras=1" onNavigate={() => {
                    if (location.pathname.startsWith("/payment")) close();
                  }}>{checkout("checkoutTitle")} <ArrowRight size={18} aria-hidden="true" /></Link>
                </footer>}
              </> : <OrdersFeed status={orderStatus} onStatusChange={changeOrderStatus}
                onCancel={id => setSheet({ type: "cancel", id })} onReview={id => setSheet({ type: "review", id })} />}
            </SlidingTabList>
          </Tabs>
          <button className="catalog-basket-close" data-android-back="" ref={closeButton} type="button" aria-label={t("close")} onClick={close}>
            <X size={22} aria-hidden="true" />
          </button>
          {open && !isBasket && sheet?.type === "review" && <OrderReviewSheet reference={sheet.id} onClose={() => setSheet(null)} />}
          {open && !isBasket && sheet?.type === "cancel" && <CancelOrderSheet orderId={sheet.id}
            onClose={() => setSheet(null)}
            onCancelled={() => {
              setSheet(null);
              changeOrderStatus("cancelled");
            }} />}
        </section>
      </FocusScope>
    </>
  );
}
