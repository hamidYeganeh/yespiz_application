"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { memo, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { menu } from "@/shared/base-menu";
import { BasketDockContext, CatalogPreviewContext } from "../components/catalog-preview-context";
import { FeedNavigation, type FeedTab } from "../feed-navigation";
import { CatalogHeader, CatalogToolbar } from "../catalog-controls";
import { HomeFeed } from "../home-feed";
import { MenuTab } from "../menu/menu-route";
import { menuScroll } from "../menu/menu-session";
import { restoreCatalogScroll } from "../components/smooth-scroll";
import { ProfileMenu } from "../profile/profile-menu";
import { ProfilePrompt } from "../profile/profile-prompt";
import { ProductPreview } from "./shopping-motion";
import { BasketPreview } from "../payment/basket-preview";
import { useBasketConfirmation } from "../payment/basket-confirmation";
import { useBasketSlide } from "./use-basket-slide";
import { useGuest } from "../components/guest-session";
import { SiteHeader, SiteFooter } from "@/shell";

const screens = { home: memo(HomeFeed), menu: memo(MenuTab) } as const;
type Selection = {
  id: string;
  origin: FeedTab;
  clip: string;
  photo: { x: number; y: number; width: number; height: number } | null;
};

export function MainTabs() {
  const path = usePathname().replace(/\/$/, "");
  const [selection, setSelection] = useState<(Selection & { source?: HTMLElement | null }) | null>(null);
  const [showProduct, setProductOpen] = useState(false);
  // A link such as "See all" can navigate inside the same mounted tab layout.
  const productOpen = showProduct && path === `/menu/${selection?.id}`;
  const catalog = useRef<HTMLDivElement>(null);
  const basket = useBasketSlide(catalog, {
    onClosed: () => {
      if (location.pathname.replace(/\/$/, "") === "/orders") window.history.replaceState(null, "", "/");
    },
  });
  const openOrdersFromRoute = useEffectEvent(() => basket.openBasket("orders"));
  const dismissBasketOnPop = useEffectEvent(basket.closeBasket);
  const hasBasketFrame = basket.frame !== null;
  const { confirmAddition, confirmation } = useBasketConfirmation(basket.openBasket, hasBasketFrame);
  const current = path === "/menu" ? "menu" : path === "/profile" ? "profile" : path.startsWith("/menu/") ? selection?.origin ?? "menu" : "home";
  const product = productOpen && selection ? menu.find(item => item.id === selection.id) : undefined;
  const viewport = useRef<HTMLDivElement>(null);
  const [homeToolbar, setHomeToolbar] = useState<HTMLDivElement | null>(null);
  const [menuToolbar, setMenuToolbar] = useState<HTMLDivElement | null>(null);
  const lastScroll = useRef<number | null>(null);
  const lastTab = useRef(current);
  const [inlineControls, setInlineControls] = useState(false);
  const t = useTranslations("Application.home");
  const dish = useTranslations("Application.menu");
  const guest = useGuest();
  const title = product ? dish(product.key) : current === "menu" ? dish("menuTitle")
    : t(path === "/orders" ? "orders" : current === "profile" && guest ? "guestMenu" : current);

  useEffect(() => {
    if (path === "/orders") openOrdersFromRoute();
  }, [path]);

  const openProduct = useCallback((id: string, anchor: HTMLElement) => {
    // Read the committed tab at click time so switching tabs keeps the
    // preview context stable for every mounted pizza card.
    const origin = lastTab.current;
    if ((origin !== "home" && origin !== "menu") || !menu.some(item => item.id === id)) return false;
    const frame = viewport.current?.getBoundingClientRect();
    if (!frame) return false;
    const tile = anchor.getBoundingClientRect();
    const source = anchor.querySelector<HTMLElement>("[data-product-photo]") ?? anchor.querySelector("img");
    const photo = source?.getBoundingClientRect();
    const clip = `inset(${Math.max(0, tile.top)}px ${Math.max(0, frame.right - tile.right)}px ${Math.max(0, window.innerHeight - tile.bottom)}px ${Math.max(0, tile.left - frame.left)}px round 1.25rem)`;
    const next = { id, origin, clip, photo: photo ? { x: photo.x, y: photo.y, width: photo.width, height: photo.height } : null };
    // Keep the exact card in memory only. The same dish can appear twice on Home.
    setSelection({ ...next, source });
    setProductOpen(true);
    window.history.pushState({ yespizProduct: next }, "", `/menu/${id}/`);
    return true;
  }, [setSelection, setProductOpen]);
  const preview = useMemo(() => ({ openProduct, confirmAddition }), [openProduct, confirmAddition]);

  function closeProduct() {
    setProductOpen(false);
  }

  function finishProductExit() {
    // Let the return flight paint before Next restores the catalog route.
    // A browser Back has already moved to the previous history entry.
    if (!showProduct && selection && window.history.state?.yespizProduct?.id === selection.id) {
      window.history.back();
    }
  }

  useEffect(() => {
    const restore = () => {
      const restored = location.pathname.startsWith("/menu/") ? window.history.state?.yespizProduct as Selection | undefined : undefined;
      if (restored) setSelection(previous => previous?.id === restored.id && previous.origin === restored.origin
        ? { ...restored, source: previous.source } : restored);
      setProductOpen(Boolean(restored));
      if (location.pathname.replace(/\/$/, "") !== "/orders") dismissBasketOnPop();
    };
    const frame = requestAnimationFrame(() => { if (window.history.state?.yespizProduct) restore(); });
    window.addEventListener("popstate", restore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  const escapeBasket = useEffectEvent(basket.closeBasket);
  useLayoutEffect(() => {
    if (!productOpen && !hasBasketFrame) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("dialog[open]")) return;
      if (hasBasketFrame) escapeBasket();
      else if (productOpen) closeProduct();
    };
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", escape);
    };
  }, [productOpen, hasBasketFrame]);

  useLayoutEffect(() => {
    const previous = lastTab.current;
    lastTab.current = current;
    const top = current === "menu" ? menuScroll.get(new URLSearchParams(location.search).toString()) : undefined;
    if (top !== undefined || previous !== current) restoreCatalogScroll(top ?? 0);
    const delta = window.scrollY - (lastScroll.current ?? window.scrollY);
    lastScroll.current = window.scrollY;
    if (previous === current || previous === "profile" || current === "profile") return;

    // Hold the outgoing list at its previous scroll position. Only move the
    // controls with their panels when they are at different vertical offsets.
    const track = viewport.current?.querySelector<HTMLElement>(".catalog-track");
    const outgoing = track?.querySelector<HTMLElement>(":scope > [inert]");
    if (!track || !outgoing || Math.abs(delta) < 1) return;
    const slide = track.getAnimations().find(animation =>
      animation instanceof CSSTransition && animation.transitionProperty === "transform");
    if (!slide) return;
    outgoing.style.top = delta + "px";
    setInlineControls(true);
    const reset = () => {
      outgoing.style.removeProperty("top");
      setInlineControls(false);
    };
    slide.addEventListener("finish", reset);
    slide.addEventListener("cancel", reset);
    return () => {
      slide.removeEventListener("finish", reset);
      slide.removeEventListener("cancel", reset);
      reset();
    };
  }, [current]);

  useEffect(() => {
    const query = new URLSearchParams(location.search).toString();
    const rememberScroll = () => {
      lastScroll.current = window.scrollY;
      if (current === "menu") menuScroll.set(query, window.scrollY);
    };
    window.addEventListener("scroll", rememberScroll, { passive: true });
    return () => window.removeEventListener("scroll", rememberScroll);
  }, [current]);

  useEffect(() => {
    document.title = `Yespiz · ${title}`;
  }, [title]);

  return (
    <motion.div className="main-tabs" data-basket-sliding={basket.style ? "" : undefined} style={basket.style}>
      <CatalogPreviewContext.Provider value={preview}>
        <SiteHeader openBasket={basket.openBasket} inactive={productOpen || hasBasketFrame} />
        <div ref={catalog} className="catalog-layer" inert={productOpen || (basket.open && !basket.hideCatalog)} aria-hidden={basket.hideCatalog || undefined}>
          <div className="catalog-surface">
            <div ref={viewport} className="main-tab-viewport">
              <main className="home-feed" hidden={current === "profile"}>
                <CatalogHeader title={current === "menu" ? dish("menuTitle") : t("home")} />
                <div className="home-content">
                  <div className="catalog-tools" ref={setHomeToolbar} hidden={current !== "home"} />
                  <div className="catalog-tools" ref={setMenuToolbar} hidden={current !== "menu"} />
                  <div className="catalog-track" data-tab={current}>
                    {(["home", "menu"] as const).map(tab => {
                      const Screen = screens[tab];
                      const toolbar = tab === "home" ? homeToolbar : menuToolbar;
                      const active = tab === current;
                      return <div key={tab} className="main-tab-content" inert={!active} data-active={active ? "" : undefined}>
                        <CatalogToolbar.Provider value={inlineControls ? null : toolbar}>
                          <Screen />
                        </CatalogToolbar.Provider>
                      </div>;
                    })}
                  </div>
                </div>
                {!guest && current === "home" && !productOpen && !hasBasketFrame && <ProfilePrompt />}
              </main>
              {current === "profile" && <ProfileMenu />}
            </div>
          </div>
          <BasketDockContext.Provider value={{ openBasket: basket.openBasket, basketSwipe: basket.swipe }}>
            <FeedNavigation current={current} />
          </BasketDockContext.Provider>
        </div>
        <SiteFooter inactive={productOpen || hasBasketFrame} />
      </CatalogPreviewContext.Provider>
      <AnimatePresence onExitComplete={finishProductExit}>
        {product && selection && <ProductPreview key={product.id} item={product} clip={selection.clip} photo={selection.photo}
          source={selection.source} close={closeProduct} />}
      </AnimatePresence>
      {!productOpen && !hasBasketFrame && confirmation}
      {(basket.frame || basket.warm) && <BasketPreview parked={!basket.frame} open={basket.open} view={basket.view} onViewChange={basket.setView} swipe={basket.swipe} close={basket.closeBasket} />}
    </motion.div>
  );
}
