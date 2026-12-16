import { DragGuard } from "./components/drag-guard";
import type { Viewport } from "next";
import { Suspense } from "react";
import { NavigationFeedback } from "./components/navigation-feedback";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/poppins/latin-900.css";
import "@fontsource/poppins/latin-900-italic.css";
import { DemoLocale } from "./components/demo-locale";
import { GuestSession } from "./components/guest-session";
import { Website } from "./components/website";
import {getLocale, getTranslations} from "next-intl/server";
import {ThemeProvider} from "next-themes";
import { SmoothScroll } from "./components/smooth-scroll";
import "./globals.css";
import "@/shared/styles/glass-fields.css";
import "@/shared/icons/styles.css";
import "./desktop.css";
import "./website.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata() {
  const t = await getTranslations("Application.home");
  return {title: `Yespiz · ${t("title")}`};
}

export default async function RootLayout({children}: { children: React.ReactNode }) {
  return (
    <html lang={await getLocale()} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <DemoLocale>
            <DragGuard />
            <SmoothScroll />
            <Suspense fallback={null}><NavigationFeedback /></Suspense>
            <div className="navigation-logo" aria-hidden="true" />
            <GuestSession><Website>{children}</Website></GuestSession>
          </DemoLocale>
        </ThemeProvider>
      </body>
    </html>
  );
}
