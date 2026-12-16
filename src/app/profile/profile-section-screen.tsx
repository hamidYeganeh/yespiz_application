"use client";

import { useTranslations } from "next-intl";
import { Account } from "./account";
import { AddressBook, Payments } from "./address-payment";
import { ProfileHeader } from "./back-button";
import { Favorites } from "./favorites";
import { useGuest } from "../components/guest-session";
import { Help } from "./help";
import { Friends } from "./friends";
import { Security } from "./security";
import { profileSections, settingsSections } from "./sections";

type Section = Exclude<typeof profileSections[number], "settings" | "logout" | "offers" | "language" | "sounds">;

export function ProfileSectionScreen({ section }: { section: Section }) {
  const t = useTranslations("Application.profile");
  const guest = useGuest();
  const home = useTranslations("Application.home");
  const inSettings = settingsSections.some(id => id === section);

  return (
    <main className="profile settings-screen mx-auto min-h-dvh max-w-(--app-width) bg-surface px-(--page-gutter) py-3 text-surface-foreground">
      <ProfileHeader parent={inSettings ? "settings" : undefined} title={t(section)} />
      {["payment", "favorites", "help"].includes(section) && <p className="mb-5 text-sm text-muted">
        {guest && section === "favorites" ? home("guestFavorites") : t(`intro.${section}`)}
      </p>}
      {section === "account" ? <Account />
        : section === "address" ? <AddressBook />
        : section === "payment" ? <Payments />
        : section === "invite" ? <Friends />
        : section === "help" ? <Help />
        : section === "favorites" ? <Favorites />
        : <Security />}
    </main>
  );
}
