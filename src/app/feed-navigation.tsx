"use client";
import { BottomNavigation, BottomNavigationItem } from "@animate-ui/react/primitives/bottom-navigation";
import { GridTabHighlight } from "@/components/ui/sliding-tabs";
import { TitleLetters } from "@/components/ui/animated-title";
import { Modal } from "@heroui/react";
import { useRef, useState, type ComponentProps, type Ref } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BasketDock } from "./payment/basket-bar";
import { HomeOrder } from "./orders/home-order";
import { resetMenuView } from "./menu/menu-session";
import { playDockIcon, useDockPlayer } from "./components/dock-icon";
import { ProfileMenuLinks, ProfileNotifications } from "./profile/profile-menu";
import { useGuest } from "./components/guest-session";
import { ThemeSwitch } from "./theme-switch";

const tabs = [
  ["home", "/"],
  ["menu", "/menu/"],
] as const;

export type FeedTab = (typeof tabs)[number][0] | "profile";

export function FeedMenuLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string }) {
  return <Link {...props} href={href} prefetch={false} onNavigate={(event) => {
    event.preventDefault();
    resetMenuView(href);
    window.history.pushState(null, "", href);
  }} />;
}

export function FeedNavigation({ current }: { current: FeedTab }) {
  const guest = useGuest();
  const t = useTranslations("Application.home");
  const [menuHref, setMenuHref] = useState("/menu/");
  const [profileOpen, setProfileOpen] = useState(false);
  const dock = useRef<HTMLDivElement>(null);
  const profileTitle = t(guest ? "guestMenu" : "profile");
  const closeProfile = () => setProfileOpen(false);
  const toggleProfile = () => setProfileOpen(open => !open);

  function navigateTab(key: FeedTab, href: string) {
    if (key === current) return;
    if (current === "menu") setMenuHref(location.pathname + location.search);
    window.history.pushState(null, "", href);
  }

  const dockProps = { current, menuHref, profileOpen, toggleProfile, navigateTab };

  return <>
    <FeedDock {...dockProps} dockRef={dock} />
    <Modal.Backdrop isOpen={profileOpen} onOpenChange={setProfileOpen} className="profile-drawer-backdrop"
      ref={node => { dock.current?.toggleAttribute("data-covered", Boolean(node)); }}>
      <Modal.Container size="full" placement="bottom" className="profile-drawer-container">
        <Modal.Dialog className="profile-drawer-layer">
          <FeedDock {...dockProps} companion />
          <section className="profile profile-drawer profile-quick">
            <Modal.Header>
              <Modal.Heading aria-label={profileTitle}><TitleLetters>{profileTitle}</TitleLetters></Modal.Heading>
              {guest ? <ThemeSwitch /> : <ProfileNotifications onNavigate={closeProfile} />}
            </Modal.Header>
            <Modal.Body data-lenis-prevent>
              <ProfileMenuLinks onNavigate={closeProfile} />
            </Modal.Body>
          </section>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  </>;
}

function FeedDock({ current, menuHref, profileOpen, toggleProfile, navigateTab, companion = false, dockRef }: {
  dockRef?: Ref<HTMLDivElement>;
  current: FeedTab;
  menuHref: string;
  profileOpen: boolean;
  toggleProfile: () => void;
  navigateTab: (key: FeedTab, href: string) => void;
  companion?: boolean;
}) {
  const t = useTranslations("Application.home");
  const menuTitle = useTranslations("Application.menu")("menuTitle");
  const homeIcon = useDockPlayer("home");
  const guest = useGuest();
  const menuLabel = guest ? (profileOpen ? "closeGuestMenu" : "guestMenu") : (profileOpen ? "closeProfileMenu" : "profileMenu");
  return (
    <div ref={dockRef} className="feed-dock" data-menu-motion={companion ? (profileOpen ? "fold" : "unfold") : undefined}>
      {!companion && current !== "profile" && <HomeOrder />}
      <button type="button" className="dock-button dock-profile" aria-label={t(menuLabel)}
        aria-haspopup="dialog" aria-expanded={profileOpen} data-android-back={companion || undefined} autoFocus={companion} onClick={toggleProfile}>
        <svg className="dock-toggle-icon" width={20} height={20} viewBox="0 0 20 20"
          fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path className="dock-toggle-top" d="M1 3h18" />
          <path className="dock-toggle-middle" d="M1 10h18" />
          <path className="dock-toggle-bottom" d="M1 17h18" />
        </svg>
      </button>
      <BottomNavigation className="home-nav" value={current} aria-label={t("navigation")} inert={companion}>
        {!companion && current !== "profile" && (
          <GridTabHighlight className="home-nav-highlight" index={current === "menu" ? 1 : 0} />
        )}
        {tabs.map(([key, href]) => {
          const label = key === "menu" ? menuTitle : t(key);
          const target = key === "menu" ? menuHref : href;
          return <BottomNavigationItem key={key} value={key} asChild>
            <Link href={target} prefetch={false} aria-label={label} onClick={event => playDockIcon(event.currentTarget)} onNavigate={event => {
              event.preventDefault();
              navigateTab(key, target);
            }}>
              {key === "home" ? (
                <span className="dock-home-icon" aria-hidden="true">
                  <span className="dock-player" ref={homeIcon} />
                  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor">
                    <path d="M7.5 15a4 4 0 0 1 1.59-3.19l5.7-4.32a2 2 0 0 1 2.42 0l5.7 4.32A4 4 0 0 1 24.5 15v6.25a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4zM13.5 21h5.25" />
                  </svg>
                </span>
              ) : <span className="dock-animated-icon dock-pizza-icon" aria-hidden="true" />}
              <span className="desktop-nav-label">{label}</span>
            </Link>
          </BottomNavigationItem>;
        })}
      </BottomNavigation>
      <BasketDock companion={companion} />
    </div>
  );
}
