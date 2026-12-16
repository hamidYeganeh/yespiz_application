"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useRef, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/shared/icons/icon";
import { GridTabHighlight } from "@/components/ui/sliding-tabs";
import { BrandLogo } from "./components/brand-logo";
import { playDockIcon, useDockPlayer } from "./components/dock-icon";
import { FeedMenuLink } from "./feed-navigation";
import { HomeAddresses } from "./home-addresses";
import { VoiceSearch } from "./voice-search";
import { useGuest } from "./components/guest-session";
import { signInHref } from "@/lib/sign-in-return";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import "./home.css";

// Keep the menu's filter state in MenuBrowser while its controls stay above the sliding track.
export const CatalogToolbar = createContext<HTMLElement | null>(null);

export function CatalogControls({ children }: { children: ReactNode }) {
  const toolbar = useContext(CatalogToolbar);
  return toolbar ? createPortal(children, toolbar) : <div className="catalog-tools">{children}</div>;
}

export function CatalogHeader({ title, heading }: { title: string; heading?: Ref<HTMLHeadingElement> }) {
  const guest = useGuest();
  const t = useTranslations("Application.home");
  const path = usePathname();
  return <header className="home-header">
    <h1 className="home-wordmark" ref={heading} tabIndex={-1}>
      <picture>
        <source media="(prefers-reduced-motion: no-preference)" type="image/webp" srcSet="/brand/yespiz-home-loop.webp" />
        <BrandLogo />
      </picture>
      <span className="sr-only"> · {title}</span>
    </h1>
    {guest ? <Link className="guest-sign-in" href={signInHref(path.replace(/\/$/, "") || "/")}>
      {t("signIn")} <ArrowUpRight size={17} aria-hidden />
    </Link> : <HomeAddresses />}
  </header>;
}

type SearchActions = { search: () => void; editFilters: () => void; filtered: boolean };

export function SearchMotionIcon() {
  const icon = useRef<HTMLSpanElement>(null);
  const player = useDockPlayer("search");
  useEffect(() => {
    const host = icon.current;
    if (!host) return;
    const control = host.closest("button, a, .search-field__group");
    let lastPlay = -Infinity;
    const play = () => {
      if (performance.now() - lastPlay < 1100) return;
      lastPlay = performance.now();
      playDockIcon(host);
    };
    // Both catalog toolbars stay mounted. Play when this one becomes visible.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) play();
    });
    observer.observe(host);
    control?.addEventListener("pointerenter", play);
    control?.addEventListener("focusin", play);
    return () => {
      observer.disconnect();
      control?.removeEventListener("pointerenter", play);
      control?.removeEventListener("focusin", play);
    };
  }, []);
  return <span className="catalog-search-icon" ref={icon} aria-hidden="true">
    <span className="dock-player" ref={player} />
    <Icon name="magnifying-glass" />
  </span>;
}

export function CatalogSearch({ actions }: { actions?: SearchActions }) {
  const t = useTranslations("Application");
  const label = <><SearchMotionIcon /><span className="catalog-search-label">{t("home.search")}</span></>;
  if (!actions) return <div className="home-search-link">
    <FeedMenuLink className="catalog-search-trigger" href="/menu/?search=true">{label}</FeedMenuLink>
    <VoiceSearch />
  </div>;

  return <div className="home-search-link">
    <button className="catalog-search-trigger" type="button" onClick={actions.search}>{label}</button>
    <button type="button" className="home-search-arrow" aria-label={t("browse.filter")} aria-haspopup="dialog"
      aria-pressed={actions.filtered} onClick={actions.editFilters}><Icon name="slider-dot-two-horizontal" /></button>
  </div>;
}

const categories = [
  { key: "all", label: "browse.allPizzas", href: "/menu/", image: "/menu/products/salamiPizza.webp" },
  { key: "spicy", label: "browse.spicy", href: "/menu/?taste=spicy", image: "/auth/chili.webp" },
  { key: "vegetarian", label: "browse.vegetarian", href: "/menu/?taste=vegetarian", image: "/menu/ingredients/freshBasil.webp" },
  { key: "promo", label: "home.freshPicks", href: "/menu/?promo=true", image: "/menu/products/piccante-angled.webp" },
] as const;

export type Category = typeof categories[number]["key"];
export function categoryIndex(category: Category) {
  return categories.findIndex(item => item.key === category);
}

export function CatalogCategories({ active = "all", onSelect }: {
  active?: Category | null;
  onSelect?: (category: Category) => void;
}) {
  const t = useTranslations("Application");
  return <nav className="home-shortcuts" aria-label={t("browse.filter")}>
    {active && <GridTabHighlight className="category-highlight" index={categoryIndex(active)}
      from={onSelect ? 0 : undefined} />}
    {categories.map(({ key, label, href, image }) => {
      const content = <>
        <span>{t(label)}</span>
        {key === "spicy" && <Image className="shortcut-pepperoni" src="/menu/ingredients/pepperoni-cinematic.webp" alt="" width={100} height={100} loading="eager" />}
        <Image src={image} alt="" width={136} height={136} loading="eager" />
        {key === "promo" && <b aria-hidden="true">%</b>}
      </>;
      return onSelect
        ? <button key={key} type="button" data-category={key} aria-pressed={active === key} onClick={() => onSelect(key)}>{content}</button>
        : <FeedMenuLink key={key} data-category={key} href={href} aria-current={active === key ? "true" : undefined}>{content}</FeedMenuLink>;
    })}
  </nav>;
}
