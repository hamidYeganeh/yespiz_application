"use client";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { SiteHeader, SiteFooter } from "@/shell";

import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { useSavedDish } from "../use-saved-dish";
import { catalogImage, useLiveCatalogState } from "../live-catalog";
import { pizzaTone } from "../pizza-ingredients";
import { DishOptions } from "./customize";
import { DishDetails } from "./dish-details";
import { ToppingControls } from "./controls";
import { useRecipes } from "@/shared/use-recipes";
import { adjustable, isSalami, quote, type Changes } from "@/shared/recipe-rules";
import { recipeLabels } from "../../payment/line-options";
import { PizzaPreview } from "./pizza-preview";
import { dishReviews, ReviewsContent } from "./reviews/reviews-screen";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Button as PressButton } from "@animate-ui/react/primitives/buttons/button";
import { Tabs } from "@heroui/react";
import { ChevronRight, Plus, Info, ShoppingBag, Star } from "lucide-react";
import { useCatalog } from "@/shared/use-catalog";
import { type MenuItem } from "@/shared/base-menu";
import { BackIcon } from "@/shared/icons/back-icon";
import { SlidingTabList } from "@/components/ui/sliding-tabs";
import { BackLink } from "../../components/back-link";
import { Like } from "../../components/Like";
import { RollingCounter } from "../../components/rolling-counter";
import { useBasketSlide } from "../../(tabs)/use-basket-slide";
import { BasketPreview } from "../../payment/basket-preview";
import { useBasketContents } from "../../payment/basket-bar";
import { addBasketItems, basketErrorKey, configuredLineKey, type BasketAddError } from "../../payment/cart";
import { useBasketConfirmation } from "../../payment/basket-confirmation";
import { pizzaDropOrigin } from "../../payment/pizza-drop";
import { maxLineQuantity } from "@/lib/basket-limits";
import "../../(tabs)/tabs.css";
import "../../(tabs)/shopping-motion.css";
import "./pantry.css";

type DishPresentation = {
  close: () => void;
  scrollContainer: RefObject<HTMLDivElement | null>;
};

export function DishDetail({ item: initialItem, presentation }: { item: MenuItem; presentation?: DishPresentation }) {
  const { menu } = useCatalog();
  const item = menu.find(entry => entry.id === initialItem.id) ?? initialItem;
  const { items, failed, retry } = useLiveCatalogState();
  const live = items?.find(entry => entry.id === item.id);
  const image = (live && catalogImage(live)) ?? item.image;
  const price = live?.price ?? Math.round(item.price * 100);
  const [sheet, setSheet] = useState<"info" | "reviews" | null>(null);
  const t = useTranslations("Application.menu");
  const back = useTranslations("Application.profile")("back");
  const format = useFormatter();
  const money = (cents: number) => format.number(cents / 100, { style: "currency", currency: "EUR" });
  const [tab, setTab] = useState("extras");
  const [liked, toggleSaved] = useSavedDish(item.id);
  const title = live?.name ?? t(item.key);
  const { recipes, status: recipeStatus } = useRecipes();
  const rules = recipes[item.id];
  const customizable = !!live || rules.some(adjustable);
  const selectedTab = !customizable && tab === "extras" ? "details" : tab;
  const [changes, setChanges] = useState<Changes>({});
  const removed = item.ingredients.filter(key => changes[key] === -2);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<BasketAddError | null>(null);
  const dish = useRef<HTMLElement>(null);
  const footer = useRef<HTMLElement>(null);
  const { count, subtotal } = useBasketContents();
  const basket = useBasketSlide(dish, { footer, scrollContainer: presentation?.scrollContainer });
  const { confirmAddition, confirmation } = useBasketConfirmation(basket.openBasket, !!basket.frame, presentation?.scrollContainer);
  const dismiss = useEffectEvent(basket.closeBasket);
  useEffect(() => {
    if (!basket.open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [basket.open]);
  const quoted = quote(rules, changes);
  const extraCost = quoted ?? 0;
  const salami = rules.some(({ key }) => isSalami(key) && (changes[key] ?? 0) > 0);
  const unit = price + extraCost;
  const otherPizzas = menu.filter(product => product.id !== item.id);
  // Offer one of each style, prioritising the richer options after adding salami.
  const picks = (salami ? [...menu.filter(entry => entry.spicy), ...otherPizzas] : otherPizzas)
    .filter(product => product.id !== item.id)
    .filter((product, index, list) => list.findIndex(other => pizzaTone(other.ingredients) === pizzaTone(product.ingredients)) === index)
    .slice(0, 2);

  function add(trigger: HTMLElement, product: MenuItem) {
    const custom = product === item;
    if (custom && quoted === null) return;
    const line = custom && Object.keys(changes).length ? {
      id: item.id, name: title, quantity, unitPrice: unit, extraCents: extraCost, removed,
      changes, toppings: [],
    } : null;
    const key = line ? configuredLineKey(line) : product.id;
    const failure = line ? addBasketItems({}, [{ ...line, key }]) : addBasketItems({ [key]: custom ? quantity : 1 });
    setError(failure);
    if (!failure) confirmAddition(key, custom ? pizzaDropOrigin(trigger) : trigger.getBoundingClientRect());
  }

  return <motion.div className="main-tabs pantry-layout" data-basket-sliding={basket.style ? "" : undefined} style={basket.style}>
    <SiteHeader openBasket={basket.openBasket} inactive={basket.open} />
    <main className="catalog-layer pantry dish" ref={dish} inert={basket.open && !basket.hideCatalog} aria-hidden={basket.hideCatalog || undefined}>
      <nav className="pantry-nav">
        {presentation ? <button className="pantry-back" aria-label={back} onClick={presentation.close}><BackIcon /></button>
          : <BackLink className="pantry-back" href="/menu" aria-label={back}
            parents={["/", "/profile/favorites", "/payment", ...menu.filter(other => other !== item).map(other => "/menu/" + other.id)]}>
            <BackIcon />
          </BackLink>}
        <button type="button" className="pantry-rating" aria-haspopup="dialog" onClick={() => setSheet("reviews")}>
          <span>{dishReviews.map(({ key, avatar }) => <Image key={key} src={avatar} alt="" width={24} height={24} />)}</span>
          <Star size={14} fill="currentColor" /> <b>{live?.rating ?? item.rating}</b> {t("reviewCount", { count: live?.ratingCount ?? item.ratings })} <ChevronRight size={14} />
        </button>
        <Like liked={liked} onToggle={toggleSaved} label={t("saveDish")} />
      </nav>
      <div className="catalog-surface">
        <div className="main-tab-viewport">
          <header className="pantry-hero" data-recipe={item.category}>
            <Image className="pantry-glow" src={image} alt="" width={540} height={540} loading="eager" />
            <AnimatedTitle data-long={title.length > 16 ? "very" : title.length > 12 ? "long" : undefined}>{title}</AnimatedTitle>
            <p><button className="pantry-info" aria-haspopup="dialog" onClick={() => setSheet("info")}>
              <span aria-live="polite">{Object.keys(changes).length
                ? recipeLabels(changes, t).join(" · ")
                : t(`${item.key}Short`)}</span> <Info size={13} />
            </button></p>
            <PizzaPreview image={image} changes={changes} scrollContainer={presentation?.scrollContainer} />
          </header>
          <Tabs selectedKey={selectedTab} onSelectionChange={key => setTab(String(key))} className="pantry-panel">
            <SlidingTabList label={title} className="pantry-tabs" value={selectedTab}
              items={[
                ...(customizable ? [["extras", t("customize")] as const] : []),
                ["details", t("dishDetails")],
                ["suggest", t("forYou")],
              ]}>
              {selectedTab === "extras" ? (
                live ? <DishOptions item={live} standalone={false} connectionFailed={failed} retry={retry} />
                  : recipeStatus === "loading" ? <LoadingSkeleton layout="rows" />
                  : <ToppingControls item={item} rules={rules} changes={changes} onChange={setChanges} />
              ) : selectedTab === "details" ? <DishDetails item={item} changes={changes} /> : <>
                <div className="pantry-label"><h2>{t("recommend")}</h2>
                  <Link href="/menu/?recommended=true">{t("seeAll")} <ChevronRight size={14} /></Link>
                </div>
                {picks.map(product => <div key={product.id} className="pantry-row">
                  <Image alt="" src={product.image} width={56} height={56} />
                  <Link href={`/menu/${product.id}/`}><h3>{t(product.key)}</h3><p>{money(product.price * 100)}</p></Link>
                  <PressButton className="pantry-plus" aria-label={t("addDish", { name: t(product.key) })} onClick={e => add(e.currentTarget, product)}><Plus size={18}/></PressButton>
                </div>)}
              </>}
            </SlidingTabList>
          </Tabs>
        </div>
      </div>
      <footer className="dish-purchase" ref={footer}>
        {quoted === null && <p role="alert">{t("recipeChanged")} <button type="button" onClick={() => setChanges({})}>{t("resetExtras")}</button></p>}
        {error && <p role="alert">{t(basketErrorKey[error], { max: maxLineQuantity })}</p>}
        {(extraCost > 0 || count > 0) && <div className="pantry-summary">
          <span>{extraCost > 0 && `${money(price)} + ${t("extraPrice", { price: money(extraCost) })}`}</span>
          {count > 0 && <button aria-haspopup="dialog" aria-expanded={basket.open} {...basket.swipe}
            onClick={event => {
              basket.swipe.onClick(event);
              if (!event.defaultPrevented) basket.openBasket();
            }} aria-label={t("viewBasket")}><ShoppingBag size={15} />{count} · {money(subtotal * 100)}<ChevronRight size={14} /></button>}
        </div>}
        <div className="pantry-actions">
          <RollingCounter start={1} min={1} max={maxLineQuantity} value={quantity} onChange={setQuantity}
            label={t("quantity")} lessLabel={t("decrease")} moreLabel={t("increase")} />
          <PressButton disabled={quoted === null} className="primary-action" onClick={e => add(e.currentTarget, item)}>
            {t("addToBasket")} <strong aria-live="polite" key={unit * quantity}>{money(unit * quantity)}</strong>
          </PressButton>
        </div>
      </footer>
      {sheet === "reviews" && <BottomSheet className="reviews-sheet" title={t("reviewTitle")}
        closeLabel={t("close")} onClose={() => setSheet(null)}>
        <ReviewsContent dish={item} />
      </BottomSheet>}
      {sheet === "info" && <BottomSheet title={title} fitContent closeLabel={t("close")} onClose={() => setSheet(null)}>
        {() => <div className="pantry-facts">
          <p>{t(`${item.key}Description`)}</p>
          <dl>
            <div><dt>{t("crust")}</dt><dd>{t("crisp")}</dd></div>
            {item.originalPrice !== undefined && <div><dt>{t("promo")}</dt><dd><del>{money(item.originalPrice * 100)}</del> {money(price)}</dd></div>}
          </dl>
        </div>}
      </BottomSheet>}
    </main>
    <SiteFooter inactive={basket.open} />
    {!basket.frame && confirmation}
    {(basket.frame || basket.warm) && <BasketPreview parked={!basket.frame} open={basket.open} view={basket.view} onViewChange={basket.setView}
      swipe={basket.swipe} close={basket.closeBasket} />}
  </motion.div>;
}
