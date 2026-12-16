"use client";

import { BackIcon } from "@/shared/icons/back-icon";
import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { BackLink } from "../components/back-link";
import { useGuest } from "../components/guest-session";
import "./profile-header.css";

type ProfileHeaderProps = {
  title: string;
  parent?: "settings" | "help" | "offers" | "notifications";
  className?: string;
};

export function ProfileHeader({ title, parent, className = "" }: ProfileHeaderProps) {
  const t = useTranslations("Application.profile");
  const app = useTranslations("Application");
  const guest = useGuest();
  const back = parent === "notifications" ? "/notifications" : parent ? `/profile/${parent}` : "/";

  return <header className={`profile-page-header ${className}`}>
    <BackLink href={back} aria-label={t("back")} className="profile-page-back">
      <BackIcon />
    </BackLink>
    <div className="profile-page-heading">
      <AnimatedTitle>{title}</AnimatedTitle>
      <nav aria-label={t("breadcrumb")} className="profile-breadcrumb">
        <ol>
          <li><BackLink href="/">{app("home.home")}</BackLink></li>
          {!guest && <li>
            <ChevronRight size={14} aria-hidden="true" />
            <BackLink href="/profile">{t("title")}</BackLink>
          </li>}
          {parent && <li>
            <ChevronRight size={14} aria-hidden="true" />
            <BackLink href={back}>{parent === "notifications" ? app("notifications.title") : t(parent)}</BackLink>
          </li>}
        </ol>
      </nav>
    </div>
  </header>;
}
