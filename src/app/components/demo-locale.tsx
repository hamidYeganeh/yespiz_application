"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { isLocale, type Locale } from "@/shared/i18n/locales";
import english from "@/shared/i18n/messages/en";
import german from "@/shared/i18n/messages/de-AT";

const storageKey = "yespiz-demo-language";
const context = createContext<{ locale: Locale; setLocale: (value: Locale) => void }>({ locale: "en", setLocale: () => {} });
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}
function getLocale(): Locale {
  const saved = localStorage.getItem(storageKey);
  return isLocale(saved) ? saved : "en";
}
function setLocale(value: Locale) {
  localStorage.setItem(storageKey, value);
  document.documentElement.lang = value;
  window.dispatchEvent(new Event("storage"));
}
export function DemoLocale({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getLocale, (): Locale => "en");
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  return <context.Provider value={{ locale, setLocale }}><NextIntlClientProvider locale={locale} timeZone="UTC" messages={locale === "en" ? english : german}>{children}</NextIntlClientProvider></context.Provider>;
}
export function useDemoLocale() { return useContext(context); }

