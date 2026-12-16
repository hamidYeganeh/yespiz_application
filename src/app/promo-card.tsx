"use client";

import { ArrowUpRight, Sparkle } from "@/shared/icons/icon";
import { Chip } from "@heroui/react";
import Image from "next/image";
import { ButtonLink } from "./components/button-link";
import { useFormatter, useTranslations } from "next-intl";
import { A11y, EffectCards, Keyboard, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useCatalog } from "@/shared/use-catalog";
import { type MenuItem } from "./menu/[id]/catalog";
import { useState } from "react";
import "swiper/css";
import "swiper/css/effect-cards";
import "swiper/css/pagination";
import "./promo-card.css";

export function PromoCard({ item, active }: { item: MenuItem; active: boolean }) {
  const t = useTranslations("Application.home");
  const dish = useTranslations("Application.menu");
  const format = useFormatter();
  return <article className="promo-card" inert={!active}>
    <span className="promo-tab"><Sparkle aria-hidden="true" />{t("freshPicks")}</span>
    <div className="promo-copy">
      <h2><span>{dish(item.key)}</span><strong>{t("pizzaLove")}</strong></h2>
      <ul>{item.ingredients.slice(0, 3).map(key => <li key={key}><Chip size="sm">{dish(key)}</Chip></li>)}{item.ingredients.length > 3 && <li><Chip size="sm">+{item.ingredients.length - 3}</Chip></li>}</ul>
      <b>{format.number(item.price, { style: "currency", currency: "EUR" })}</b>
    </div>
    <Image className="promo-pizza" src={item.image} alt="" width={360} height={360} sizes="(max-width: 540px) 58vw, 290px" />
    <ButtonLink variant="primary" size="lg" className="promo-order" href={`/menu/${item.id}`}>{t("orderNow")} <ArrowUpRight size={16} /></ButtonLink>
  </article>;
}

export function PromoDeck() {
  const featured = useCatalog().menu.filter(item => item.promo);
  const t = useTranslations("Application.home");
  const [activeIndex, setActiveIndex] = useState(0);
  return <section aria-label={t("freshPicks")} className="promo-deck">
    <Swiper modules={[EffectCards, Pagination, Keyboard, A11y]} effect="cards"
      cardsEffect={{ slideShadows: false, perSlideOffset: 5, perSlideRotate: 2 }}
      initialSlide={activeIndex} onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
      keyboard={{ enabled: true }} pagination={{ clickable: true }} grabCursor rewind>
      {featured.map((item, index) => (
        <SwiperSlide key={item.id}><PromoCard item={item} active={index === activeIndex} /></SwiperSlide>
      ))}
    </Swiper>
  </section>;
}
