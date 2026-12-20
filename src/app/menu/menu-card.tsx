"use client";

import { Card } from "@heroui/react";
import { Like } from "../components/Like";
import { Icon } from "@/shared/icons/icon";
import Image from "next/image";
import { ProductImage } from "./product-image";
import Link, { useLinkStatus } from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useInView } from "motion/react";
import { useContext, useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { PageTransitionShared, type PageTransitionSharedProps } from "../components/page-transition";
import { CatalogPreviewContext } from "../components/catalog-preview-context";
import { menu, type MenuItem } from "./[id]/catalog";
import { catalogImage, type LiveItem } from "./live-catalog";
import { useSavedDish } from "./use-saved-dish";
import { CardBasketControl } from "./card-basket-control";
import { PizzaAtmosphere, PizzaCardIngredients, pizzaTone } from "./pizza-ingredients";
import "./menu-card.css";

function PendingNavigation() {
  const { pending } = useLinkStatus();
  return pending ? <span hidden data-menu-pending="" /> : null;
}

// In the tabs the catalog slides as one layer. Only full page navigation
// needs separate view-transition snapshots of the dish photo and title.
function CardPart({ name, ...props }: PageTransitionSharedProps) {
  if (name) return <PageTransitionShared name={name} {...props} />;
  return <span {...props} style={{ display: "inline-block" }} />;
}

type CardItem = { id: string; category?: MenuItem["category"]; key?: MenuItem["key"]; price: number; image?: string; angledPhoto?: string; ingredients?: readonly string[] };

export function MenuCard({ item, eager = false, vertical = false, graphic = false, hideSave = false, quickAdd = false, revealPhoto = false, basket, availability, liveName }: { item: CardItem; eager?: boolean; vertical?: boolean; graphic?: boolean; hideSave?: boolean; quickAdd?: boolean; revealPhoto?: boolean; basket?: { quantity:number; controls:ReactNode; details?: ReactNode }; availability?: string; liveName?: string }) {
  const t = useTranslations("Application.menu");
  const format = useFormatter();
  const [saved, toggle] = useSavedDish(item.id);
  const instance = useId().replace(/[^a-z0-9]/gi, "");
  const [opening, setOpening] = useState(false);
  const preview = useContext(CatalogPreviewContext);
  const anchor = useRef<HTMLAnchorElement>(null);
  const photoAnchor = useRef<HTMLSpanElement>(null);
  const photoInView = useInView(photoAnchor, { margin: "-48px 0px -200px 0px" });
  // The same dish can appear twice on Home. Only the activated card shares the hero names.
  const prefix = opening ? "dish-" + item.id : preview ? "" : "card-" + instance;
  const name = liveName ?? (item.key ? t(item.key) : item.id);
  const image = item.image;
  const href = "/menu/" + encodeURIComponent(item.id);
  if (basket) {
    return <Card className="basket-product">
      <Link className="basket-product-photo" transitionTypes={["slide"]} href={href} aria-label={name}>
        <PendingNavigation />
        {image && Array.from({length: Math.min(3,basket.quantity)}, (_,index) =>
          <Image key={index} src={image} width={120} height={120} sizes="96px" alt="" />)}
      </Link>
      <div className="basket-product-copy">
        <Link href={href} className="font-bold"><PendingNavigation />{name}</Link>
        {basket.details}
        <div className="basket-product-actions">
          <strong>{format.number(item.price,{style:"currency",currency:"EUR", minimumFractionDigits:0})}</strong>
          {basket.controls}
        </div>
      </div>
    </Card>;
  }
  const ingredients = item.ingredients ?? [];
  const artwork = graphic ? item.angledPhoto ?? image : image;
  const price = format.number(item.price, {
    style: "currency", currency: "EUR",
    minimumFractionDigits: vertical && Number.isInteger(item.price) ? 0 : 2,
  });
  const footerPrice = (vertical || graphic) && quickAdd && !!image;
  return <Card className={`menu-card ${vertical ? "menu-card-tall" : "menu-card-wide"}${graphic ? " menu-card-graphic" : ""}`}
    data-pizza-tone={graphic ? pizzaTone(ingredients) : undefined} data-pizza-id={graphic || vertical ? item.id : undefined}>
    <Link ref={anchor} className={`menu-card-link${graphic ? " pizza-art" : ""}`} href={href}
      aria-label={vertical && footerPrice ? `${name} · ${price}` : undefined}
      onNavigate={(event) => {
        if (anchor.current && preview?.openProduct(item.id, anchor.current)) event.preventDefault();
        else flushSync(() => setOpening(true));
      }} transitionTypes={["slide"]}>
      <PendingNavigation />
      {graphic && artwork && <PizzaAtmosphere image={artwork} eager={eager} />}
      <CardPart ref={revealPhoto ? photoAnchor : undefined} name={prefix && prefix + "-photo"} className="menu-card-photo">
        {artwork && <ProductImage data-product-photo loading={eager ? "eager" : "lazy"} data-overhead={graphic && !item.angledPhoto || undefined}
          data-photo-in-view={revealPhoto ? photoInView : undefined} src={artwork} width={280} height={280}
          sizes={graphic ? "(max-width: 544px) 54vw, 220px" : vertical ? "(max-width: 544px) calc(50vw - 24px), 220px" : "108px"} alt="" />}
      </CardPart>
      <Card.Content className="menu-card-copy">
        <strong><CardPart name={prefix && prefix + "-name"}>{name}</CardPart></strong>
        {vertical && item.key && <p className="menu-recipe">{t(`${item.key}Short`)}</p>}
        {graphic && ingredients.length > 0
          ? <PizzaCardIngredients ingredients={ingredients} />
          : !vertical && !liveName && item.key && <p>{t(`${item.key}Short`)}</p>}
        {!footerPrice && <b>{price}</b>}
        {availability && <small>{availability}</small>}
      </Card.Content>
      {!quickAdd && <span aria-hidden="true" className="menu-card-bag"><Icon name="shopping-bag" /></span>}
    </Link>
    {quickAdd && image && <div className={graphic ? "menu-card-footer" : "menu-card-quick-control"}>
      {footerPrice && <strong>{price}</strong>}
      <CardBasketControl id={item.id} name={name} image={image} />
    </div>}
    {!hideSave && <Like className="menu-card-save" iconOnly liked={saved} onToggle={toggle}
      label={t("favorite")+" · "+name} burst={28} />}
  </Card>;
}

export function LiveMenuCard({ item, vertical, graphic, hideSave, availability }: { item: LiveItem; vertical?: boolean; graphic?: boolean; hideSave?: boolean; availability?: string }) {
  const format = useFormatter();
  const presentation = menu.find(entry => entry.id === item.id);
  const name = item.name ?? item.id;
  const image = catalogImage(item);
  if (vertical) return <MenuCard item={{ id: item.id, image, price: item.price / 100 }} liveName={name}
    vertical hideSave={hideSave || !presentation} availability={availability} />;
  if (presentation && image) return <MenuCard item={{ ...presentation, image, price: item.price / 100, ingredients: item.ingredients }} liveName={name}
    graphic={graphic} hideSave={hideSave} availability={availability} />;
  return <Card><Card.Content><Link href={`/menu/${encodeURIComponent(item.id)}`}>
    {image && <Image src={image} width={140} height={140} sizes="140px" alt="" />}
    <strong>{name}</strong> · {format.number(item.price / 100, { style: "currency", currency: "EUR" })}
    {availability && ` · ${availability}`}
  </Link></Card.Content></Card>;
}
