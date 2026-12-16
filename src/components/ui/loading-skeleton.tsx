"use client";

import { useTranslations } from "next-intl";
import "./loading-skeleton.css";

type Layout = "rows" | "account" | "checkout" | "menu" | "home" | "dish" | "auth"
  | "security" | "notifications" | "orders";

function Rows({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="sk-row">
      <span className="sk-dot" />
      <div className="sk-copy"><span /><span /></div>
      <span className="sk-end" />
    </div>
  ));
}

function Content({ layout }: { layout: Layout }) {
  switch (layout) {
    case "menu":
    case "home":
      return <>
        <span className="sk-search" />
        <div className="sk-categories"><span /><span /><span /><span /></div>
        <span className="sk-title" />
        {layout === "home" ? <span className="sk-feature" /> :
          <div className="sk-grid">{[0, 1, 2, 3].map(i =>
            <div key={i} className="sk-card"><span className="sk-pizza" /><span /><span /></div>
          )}</div>}
      </>;
    case "auth":
    case "dish":
      return <>
        <span className="sk-pizza" />
        <span className="sk-title" />
        <div className="sk-copy"><span /><span /></div>
        <span className="sk-field" /><span className="sk-field" />
      </>;
    case "checkout":
      return <>
        <span className="sk-summary" />
        <span className="sk-title" />
        <Rows count={2} />
        <span className="sk-title" />
        <Rows count={1} />
        <span className="sk-field" />
      </>;
    case "account":
      return <>
        <span className="sk-avatar" />
        {[0, 1, 2, 3].map(i =>
          <div key={i} className="sk-input"><span /><span className="sk-field" /></div>)}
      </>;
    case "security":
      return <>
        <span className="sk-dot" />
        <span className="sk-title" />
        <div className="sk-copy"><span /><span /></div>
        <div className="sk-code"><span /><span /><span /><span /><span /></div>
        <span className="sk-field" />
      </>;
    case "notifications":
    case "orders":
      return <>
        {layout === "orders" && <span className="sk-field" />}
        <div className="sk-tabs"><span /><span /><span /></div>
        {layout === "notifications" && <span className="sk-summary" />}
        <Rows count={3} />
      </>;
    default:
      return <Rows count={4} />;
  }
}

// A pending navigation and its destination skeleton can overlap during handoff.
const visiblePages = new Set<HTMLElement>();
function showWordmark(node: HTMLDivElement | null) {
  if (!node) return;
  const logo = document.querySelector(".navigation-logo");
  visiblePages.add(node);
  logo?.setAttribute("data-loading", "");
  return () => {
    visiblePages.delete(node);
    if (!visiblePages.size) logo?.removeAttribute("data-loading");
  };
}

export function LoadingSkeleton({ layout = "rows", page = false }: { layout?: Layout; page?: boolean }) {
  const t = useTranslations("Application");
  return <div ref={page ? showWordmark : undefined} className="loading-skeleton" data-layout={layout} data-page={page || undefined} role="status">
    <span className="sr-only">{t("loading")}</span>
    <div className="sk-shapes" aria-hidden="true">
      {page && layout !== "auth" && <div className="sk-header"><span className="sk-dot" /><span className="sk-title" /></div>}
      <Content layout={layout} />
    </div>
  </div>;
}

export function PageSkeleton({ path }: { path: string }) {
  const route = path.replace(/\/$/, "");
  const layout = !route ? "home"
    : route === "/menu" ? "menu"
    : /^\/menu\/[^/]+$/.test(route) ? "dish"
    : route.startsWith("/auth") ? "auth"
    : route === "/profile/account" ? "account"
    : route === "/profile/security" ? "security"
    : route === "/notifications" ? "notifications"
    : route === "/orders" || route === "/orders/review" || route.endsWith("/cancel") ? "orders"
    : route === "/payment" || route === "/basket" || route.startsWith("/orders/") ? "checkout"
    : "rows";
  return <LoadingSkeleton page layout={layout} />;
}
