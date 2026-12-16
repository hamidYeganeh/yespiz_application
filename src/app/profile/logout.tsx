"use client";

import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { rememberAppEntry } from "@/lib/app-entry";

export function Logout({ close }: { close: () => void }) {
  const t = useTranslations("Application.settings");
  return <>
    <p className="text-sm">{t("logoutPrompt")}</p>
    <footer className="settings-action">
      <Button variant="secondary" onPress={close}>{t("cancel")}</Button>
      <Button variant="danger" onPress={() => rememberAppEntry("guest")}>{t("logoutYes")}</Button>
    </footer>
  </>;
}
