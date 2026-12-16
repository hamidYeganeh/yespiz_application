"use client";

import { Capacitor } from "@capacitor/core";
import { BadgePercent, Bell, CircleHelp, CreditCard, Download, Heart, MapPin, Menu, Settings, ShoppingCart, UserRound } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode, type Ref } from "react";
import { signInHref } from "@/lib/sign-in-return";
import { BrandLogo } from "./brand-logo";
import { useGuest } from "./guest-session";
import { HomeAddresses } from "../home-addresses";
import { useBasketSlide } from "../(tabs)/use-basket-slide";
import { useBasketContents } from "../payment/basket-bar";
import { BasketPreview } from "../payment/basket-preview";

const Web = createContext(false);
const subscribe = () => () => {};
const isWeb = () => !Capacitor.isNativePlatform();
const server = () => true;
const apk = "/downloads/Yespiz-Demo-1.9.6.apk";

export function Website({ children }: { children: ReactNode }) {
  const web = useSyncExternalStore(subscribe, isWeb, server);
  const path = usePathname().replace(/\/$/, "");
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-native", !isWeb());
  }, []);
  // The catalog and its product overlays each own a basket and a focus scope.
  const standalone = web && path !== "" && !/^\/(menu(?:\/\d+)?|profile|orders|launch|admin|[\w-]+-preview)$/.test(path);
  const account = web && (path.startsWith("/notifications") || (path.startsWith("/profile/") && !path.startsWith("/profile/offers")));
  return <Web.Provider value={web}>
    {standalone && <PageNavigation key={path} />}
    {account ? <div className="site-settings">
      <AccountLinks path={path} />
      <div className="site-settings-body">{children}</div>
    </div> : children}
    {standalone && !path.startsWith("/auth") && <SiteFooter />}
  </Web.Provider>;
}

function AccountLinks({ path }: { path: string }) {
  const guest = useGuest();
  const t = useTranslations("Application");
  const links = [
    { url: "/profile/account", title: t("profile.account"), icon: UserRound },
    { url: "/notifications", title: t("notifications.title"), icon: Bell },
    { url: "/profile/favorites", title: t("profile.favorites"), icon: Heart, public: true },
    { url: "/profile/offers", title: t("profile.offers"), icon: BadgePercent, public: true },
    { url: "/profile/address", title: t("profile.address"), icon: MapPin },
    { url: "/profile/payment", title: t("profile.payment"), icon: CreditCard },
    { url: "/profile/settings", title: t("profile.settings"), icon: Settings },
    { url: "/profile/help", title: t("profile.help"), icon: CircleHelp, public: true },
  ];
  return <nav className="site-sections" aria-label={t(guest ? "home.guestMenu" : "home.profile")}>
    <Link href="/profile/">{t(guest ? "home.guestMenu" : "home.profile")}</Link>
    {links.filter(item => !guest || item.public).map(({ url, title, icon: Glyph }) =>
      <Link href={url} key={url} aria-current={path === url || path.startsWith(url + "/") ? "page" : undefined}>
        <Glyph size={19} aria-hidden />{title}
      </Link>)}
  </nav>;
}

function PageNavigation() {
  const header = useRef<HTMLElement>(null);
  const basket = useBasketSlide(header);
  const close = useEffectEvent(basket.closeBasket);
  useEffect(() => {
    if (!basket.open) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) close();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [basket.open]);
  return <>
    <SiteHeader headerRef={header} openBasket={basket.openBasket} inactive={basket.open} />
    {basket.frame && <motion.div className="main-tabs site-cart" data-basket-sliding="" style={basket.style}>
      <BasketPreview open={basket.open} parked={false} view={basket.view} onViewChange={basket.setView}
        swipe={basket.swipe} close={basket.closeBasket} />
    </motion.div>}
  </>;
}

type HeaderProps = { openBasket: () => void; inactive?: boolean; headerRef?: Ref<HTMLElement> };

export function SiteHeader(props: HeaderProps) {
  return useContext(Web) ? <Navigation {...props} /> : null;
}

function Navigation({ openBasket, inactive, headerRef }: HeaderProps) {
  const t = useTranslations("Application");
  const guest = useGuest();
  const german = useLocale().startsWith("de");
  const path = usePathname().replace(/\/$/, "") || "/";
  const { count } = useBasketContents();
  const navigation = [
    ["/", t("home.home")], ["/menu", t("menu.menuTitle")],
    ["/profile/offers", t("profile.offers")], ["/profile/help", t("profile.help")],
  ];
  return <header className="site-header" ref={headerRef} inert={inactive}>
    <div className="site-row">
      <Link href="/" className="site-logo" aria-label="Yespiz"><BrandLogo /></Link>
      <nav aria-label={t("home.navigation")}>
        {navigation.map(([href, label]) => <Link key={href} href={href}
          aria-current={path === href || (href !== "/" && path.startsWith(href + "/")) ? "page" : undefined}>
          {label}
        </Link>)}
      </nav>
      <div className="site-actions">
        <a className="site-download" href={apk} download aria-label={german ? "Android-App laden (Demo APK)" : "Download for Android (demo APK)"} title="Yespiz · Android Demo 1.9.6 · APK">
          <Download size={18} aria-hidden /> <span>{german ? "Android-App" : "Get the app"}</span>
        </a>
        {!guest && <HomeAddresses />}
        <Link className="site-saved" href="/profile/favorites/" aria-label={t("profile.favorites")}><Heart size={20} /></Link>
        {guest && !path.startsWith("/auth") && <Link className="site-signin" href={signInHref(path)}>{t("home.signIn")}</Link>}
        <Link href="/profile/" aria-label={t(guest ? "home.guestMenu" : "home.profile")} className="site-account">
          {guest ? <Menu size={21} /> : <UserRound size={20} />}
        </Link>
        <button className="site-basket" onClick={() => openBasket()} aria-haspopup="dialog"
          aria-label={t("menu.basket") + (count ? " (" + count + ")" : "")}>
          <ShoppingCart size={19} /><span>{t("menu.basket")}</span>
          {count > 0 && <b key={count}>{count}</b>}
        </button>
      </div>
    </div>
  </header>;
}

export function SiteFooter({ inactive }: { inactive?: boolean }) {
  const t = useTranslations("Application");
  const german = useLocale().startsWith("de");
  if (!useContext(Web)) return null;
  return <footer className="site-footer" inert={inactive}>
    <div className="site-row">
      <Link href="/" className="site-logo" aria-label="Yespiz"><BrandLogo /></Link>
      <Link href="/menu/">{t("menu.menuTitle")}</Link>
      <Link href="/profile/offers/">{t("profile.offers")}</Link>
      <Link href="/profile/help/">{t("profile.help")}</Link>
      <a href={apk} download><Download size={17} /> {german ? "Android-App laden" : "Download for Android"} · Demo 1.9.6 (APK)</a>
    </div>
  </footer>;
}
