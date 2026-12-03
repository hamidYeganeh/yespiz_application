import { getRequestConfig } from "next-intl/server";
import type english from "@/shared/i18n/messages/en";
import type { Locale } from "@/shared/i18n/locales";
declare module "next-intl" {
  interface AppConfig { Locale: Locale; Messages: typeof english }
}
export default getRequestConfig(async () => ({ locale: "en", timeZone: "UTC", messages: (await import("@/shared/i18n/messages/en")).default }));

