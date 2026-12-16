"use client";

import { ProfileHeader } from "../profile/back-button";
import { Tabs } from "@heroui/react";
import { Bell, ChevronRight, CircleCheck, CircleX, CreditCard, Pizza, Ticket, UserRound } from "lucide-react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";
import Link from "next/link";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { SlidingTabList } from "@/components/ui/sliding-tabs";
import { useProfileValue } from "../profile/profile-data";
import { order, updates, type NotificationItem } from "./notification-data";
import "./notifications.css";

const icons = {
  "order-cancelled": CircleX,
  "order-successful": CircleCheck,
  "new-services": Ticket,
  "card-connected": CreditCard,
  "account-setup": UserRound,
};

function NoticeIcon({ item }: { item: NotificationItem }) {
  const Glyph = icons[item.id];
  return <span aria-hidden="true" className="notice-icon" data-event={item.id}>
    <Glyph size={23} strokeWidth={2} />
  </span>;
}

function NoticeTime({ item, mode }: { item: NotificationItem; mode: "date" | "time" | "both" }) {
  const format = useFormatter();
  const date = new Date(item.date + ":00Z");
  return <time dateTime={date.toISOString()}>{format.dateTime(date, {
    dateStyle: mode === "time" ? undefined : "medium",
    timeStyle: mode === "date" ? undefined : "short",
    timeZone: "UTC",
  })}</time>;
}

export function NotificationList() {
  const t = useTranslations("Application.notifications");
  const checkout = useTranslations("Application.checkout");
  const [selected, setSelected] = useState<NotificationItem | null>(null);
  const [tab, setTab] = useState("all");
  const [read, , ready] = useProfileValue<string[]>("notifications-read", []);
  const visibleUpdates = updates.filter(item => tab === "all" || item.category === tab);

  function row(item: NotificationItem) {
    const isOrder = !("category" in item);
    return <li key={item.id}>
      <Link className="notice-row" href={`/notifications/${item.id}`} aria-haspopup="dialog"
        onNavigate={event => {
          event.preventDefault();
          setSelected(item);
        }}>
        <NoticeIcon item={item} />
        <span className="notice-copy">
          <strong>{t(`${item.id}.title`)}</strong>
          <NoticeTime item={item} mode={isOrder ? "time" : "both"} />
          {item.fresh && ready && !read.includes(item.id) && <span className="notice-unread" aria-label={t("new")} />}
          {isOrder && <span className="notice-summary">
            {item.id === "order-successful" ? t("order-successful.summary") : t(`${item.id}.body`)}
          </span>}
        </span>
        {!isOrder && <ChevronRight className="notice-arrow" size={18} aria-hidden="true" />}
      </Link>
    </li>;
  }

  return <>
    <Tabs className="notice-tabs" selectedKey={tab} onSelectionChange={key => setTab(String(key))}>
      <SlidingTabList value={tab} label={t("title")} className="notice-filters" panelClassName="notice-panel"
        items={[
          ["all", t("all"), <Bell key="all" aria-hidden="true" />],
          ["orders", t("orders"), <Pizza key="orders" aria-hidden="true" />],
          ["account", t("account"), <UserRound key="account" aria-hidden="true" />],
        ]}>
        {tab !== "account" && <section className="notice-card notice-order">
          <header>
            <Image src={order.image} alt="" width={56} height={56} />
            <h2>{order.restaurant}</h2>
            <NoticeTime item={order.events[0]} mode="date" />
          </header>
          <ol className="notice-timeline">{order.events.map(row)}</ol>
        </section>}
        {visibleUpdates.length > 0 && <section className="notice-updates">
          <h2>{t("updates")}</h2>
          <ul className="notice-card">{visibleUpdates.map(row)}</ul>
        </section>}
      </SlidingTabList>
    </Tabs>
    {selected && <BottomSheet fitContent title={t(`${selected.id}.title`)}
      closeLabel={checkout("close")} onClose={() => setSelected(null)}>
      <Notice item={selected} />
    </BottomSheet>}
  </>;
}

export function Header({ item }: { item?: NotificationItem }) {
  const t = useTranslations("Application.notifications");
  return <ProfileHeader parent={item ? "notifications" : undefined} title={item ? t(`${item.id}.title`) : t("title")} />;
}

export function Notice({ item }: { item: NotificationItem }) {
  const t = useTranslations("Application.notifications");
  const [read, save, ready] = useProfileValue<string[]>("notifications-read", []);
  const unread = item.fresh && ready && !read.includes(item.id);
  const markRead = useEffectEvent(() => {
    try { save(current => current.includes(item.id) ? current : [...current, item.id]); }
    catch { /* The notice stays readable if storage is unavailable. */ }
  });
  useEffect(() => {
    if (unread) markRead();
  }, [unread]);
  return <article className="py-4">
    <div className="flex items-center gap-4">
      <NoticeIcon item={item} />
      <div className="text-sm text-muted"><NoticeTime item={item} mode="both" /></div>
    </div>
    <p className="mt-3 text-sm leading-5">{t(`${item.id}.body`)}</p>
  </article>;
}
