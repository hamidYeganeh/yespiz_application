"use client";

import { Logout } from "./logout";
import { useState, type ComponentProps, type ReactNode } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { LanguagePicker } from "./language-picker";
import { Sounds } from "./preferences";
import { notifications } from "../notifications/notification-data";
import { useProfileValue } from "./profile-data";
import { ThemeSwitch } from "../theme-switch";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { AccountSummary } from "./account";
import { Icon } from "@/shared/icons/icon";
import { ArrowRight, BadgePercent, Bell, ChevronRight, CircleHelp, CreditCard, Heart, Languages, MapPin, Pencil, Pizza, Settings } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useGuest } from "../components/guest-session";
import { useDemoLocale } from "../components/demo-locale";
import { signInHref } from "@/lib/sign-in-return";
import { previousAppPath } from "../components/back-link";
import { useLocale, useTranslations } from "next-intl";
import { ProfileHeader } from "./back-button";
import { accountLinks, preferenceLinks, type profileSections } from "./sections";
import "../home.css";

// A drawer destination should have Home beneath it even if the drawer
// was opened from the pizza tab or the standalone profile route.
function ProfileDestination({ href, onNavigate, ...props }: {
  href: string;
  onNavigate?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return <Link {...props} href={href} onNavigate={event => {
    onNavigate?.();
    if (location.pathname === "/") return;
    if (previousAppPath() === "/") {
      event.preventDefault();
      router.replace(href);
    } else {
      window.history.replaceState(null, "", "/");
    }
  }} />;
}

export function ProfileMenu() {
  const t = useTranslations("Application.profile");
  const home = useTranslations("Application.home");
  const guest = useGuest();
  return (
    <main className="profile profile-menu profile-quick mx-auto min-h-dvh max-w-(--app-width)">
      <header className="tab-header">
        <AnimatedTitle>{guest ? home("guestMenu") : t("title")}</AnimatedTitle>
        {guest ? <ThemeSwitch /> : <ProfileNotifications />}
      </header>
      <ProfileMenuLinks />
    </main>
  );
}

export function ProfileNotifications({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("Application.notifications");
  const [read, , ready] = useProfileValue<string[]>("notifications-read", []);
  const unread = ready && notifications.some(item => item.fresh && !read.includes(item.id));
  return <ProfileDestination href="/notifications" className="profile-notifications" onNavigate={onNavigate}>
    <Bell size={21} strokeWidth={1.8} aria-hidden="true" />
    <span className="sr-only">{t("title")}</span>
    {unread && <span className="profile-unread"><span className="sr-only">{t("new")}</span></span>}
  </ProfileDestination>;
}

const shortcuts = [["favorites", Heart], ["offers", BadgePercent]] as const;
const groups = [
  { title: "orderingGroup", links: [["address", MapPin], ["payment", CreditCard]] },
  { title: "supportGroup", links: [["settings", Settings], ["help", CircleHelp]] },
] as const;

function GuestWelcome({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("Application.home");
  const path = usePathname();
  return <section className="guest-welcome">
    <Image src="/menu/products/salamiPizza-angled.webp" alt="" width={320} height={320} loading="eager" />
    <h2>{t("guestWelcome")}</h2>
    <p>{t("guestHint")}</p>
    <Link href={signInHref(path.startsWith("/menu") ? "/menu" : "/")} onNavigate={onNavigate}>
      {t("signIn")} <ArrowRight size={18} aria-hidden />
    </Link>
  </section>;
}

function GuestPreferences({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("Application.profile");
  const { locale, setLocale } = useDemoLocale();
  return <section className="profile-group">
    <h2>{t("supportGroup")}</h2>
    <div className="profile-quick-row guest-language">
      <Languages size={21} aria-hidden />
      <span>{t("language")}</span>
      <div role="group" aria-label={t("language")}>
        {(["en", "de-AT"] as const).map(lang => <button key={lang} type="button" lang={lang}
          aria-label={lang === "en" ? "English" : "Deutsch"} aria-pressed={lang === locale}
          onClick={() => setLocale(lang)}>{lang === "en" ? "EN" : "DE"}</button>)}
      </div>
    </div>
    <ProfileDestination className="profile-quick-row" href="/profile/help" onNavigate={onNavigate}>
      <CircleHelp size={21} aria-hidden /><span>{t("help")}</span>
      <ChevronRight className="profile-chevron" size={17} aria-hidden />
    </ProfileDestination>
  </section>;
}

export function ProfileMenuLinks({ onNavigate }: { onNavigate?: () => void }) {
  const guest = useGuest();
  const t = useTranslations("Application.profile");

  return <div className="profile-quick-content">
    {guest ? <GuestWelcome onNavigate={onNavigate} /> : <ProfileDestination href="/profile/account" className="profile-identity" onNavigate={onNavigate}>
      <AccountSummary />
      <span className="profile-edit"><Pencil size={16} strokeWidth={1.8} aria-hidden="true" /></span>
    </ProfileDestination>}
    <div className="profile-quick-links">
      {shortcuts.map(([section, Glyph]) => (
        <ProfileDestination key={section} href={`/profile/${section}`} onNavigate={onNavigate}>
          <Glyph size={23} strokeWidth={1.8} aria-hidden="true" />
          <strong>{t(section)}</strong>
          <ChevronRight className="profile-chevron" size={17} strokeWidth={1.8} aria-hidden="true" />
        </ProfileDestination>
      ))}
    </div>
    {guest ? <GuestPreferences onNavigate={onNavigate} /> : groups.map(({ title, links }) => (
      <section key={title} className="profile-group">
        <h2>{t(title)}</h2>
        {links.map(([section, Glyph]) => (
          <ProfileDestination className="profile-quick-row" key={section} href={`/profile/${section}`} onNavigate={onNavigate}>
            <Glyph size={21} strokeWidth={1.8} aria-hidden="true" />
            <span>{t(section)}</span>
            <ChevronRight className="profile-chevron" size={17} strokeWidth={1.8} aria-hidden="true" />
          </ProfileDestination>
        ))}
      </section>
    ))}
  </div>;
}

type SettingsSheet = typeof preferenceLinks[number][0] | "logout";

export function ProfileSettings({ initialSheet }: { initialSheet?: SettingsSheet }) {
  const t = useTranslations("Application.profile");
  const checkout = useTranslations("Application.checkout");
  const locale = useLocale();
  const router = useRouter();
  const [sheet, setSheet] = useState(initialSheet);

  function dismiss() {
    setSheet(undefined);
    if (initialSheet) router.replace("/profile/settings", { scroll: false });
  }

  return (
    <main className="profile profile-menu mx-auto min-h-dvh max-w-(--app-width) bg-surface text-surface-foreground">
      <ProfileHeader title={t("settings")} />
      <div className="profile-groups">
        <ProfileGroup title={t("preferencesGroup")}>
          <li><ThemeSwitch row /></li>
          {preferenceLinks.map(([section, icon]) => (
            <ProfileMenuLink key={section} section={section} icon={icon}
              onOpen={() => setSheet(section)}
              value={section === "language" ? (locale === "en" ? "English (US)" : "Deutsch (Österreich)") : undefined} />
          ))}
        </ProfileGroup>
        <ProfileGroup title={t("account")}>
          {accountLinks.map(([section, icon]) => <ProfileMenuLink key={section} section={section} icon={icon} />)}
          <ProfileMenuLink section="logout" icon="arrow-sign-out-1" onOpen={() => setSheet("logout")} />
        </ProfileGroup>
        <ProfileGroup title={locale === "en" ? "Demo tools" : "Demo-Werkzeuge"}>
          <li><Link href="/admin/" className="profile-row">
            <span className="profile-row-icon"><Pizza size={18}/></span>
            <span className="min-w-0 flex-1">{locale === "en" ? "Product admin" : "Produktverwaltung"}</span>
            <ChevronRight className="profile-chevron" size={18} aria-hidden />
          </Link></li>
        </ProfileGroup>
      </div>
      {sheet && <BottomSheet fitContent title={t(sheet)} closeLabel={checkout("close")}
        className="settings-drawer" onClose={dismiss}>
        {close => sheet === "logout" ? <Logout close={close} />
          : sheet === "language" ? <LanguagePicker label={t(sheet)} onSelect={close} />
          : <Sounds />}
      </BottomSheet>}
    </main>
  );
}

function ProfileGroup({ title, children }: { title: string; children: ReactNode }) {
  return <section className="profile-group">
    <h2>{title}</h2>
    <ul className="profile-card">{children}</ul>
  </section>;
}

function ProfileMenuLink({ section, icon, value, onOpen }: {
  section: (typeof profileSections)[number];
  icon: ComponentProps<typeof Icon>["name"];
  value?: string;
  onOpen?: () => void;
}) {
  const t = useTranslations("Application.profile");
  const content = <>
      <span className="profile-row-icon">
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1">{t(section)}</span>
      {value && <small className="profile-row-value">{value}</small>}
      <ChevronRight className="profile-chevron" size={18} aria-hidden="true" />
  </>;
  return <li className={section === "logout" ? "text-danger" : undefined}>{onOpen
    ? <button type="button" className="profile-row w-full text-start"
        aria-haspopup="dialog" onClick={onOpen}>{content}</button>
    : <Link href={`/profile/${section}`} className="profile-row">{content}</Link>}
  </li>;
}
