"use client";

import { Button } from "@heroui/react";
import { ChevronRight, Clock3 } from "lucide-react";
import { BottomSheet } from "./xevrion-stacked-drawer";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

function localDay(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function ScheduleOrder({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const locale = useLocale();
  const t = useTranslations("Application.checkout");
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [clock, setClock] = useState(0);
  const reduce = useReducedMotion();
  const now = new Date(clock);
  const dates = Array.from({ length: 7 }, (_, offset) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
  const lastDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 91);
  const draft = new Date(day + "T" + time);
  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setClock(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [open]);
  function edit() {
    const timestamp = Date.now();
    const initial = Date.parse(value) > timestamp ? new Date(value) : new Date(timestamp + 3600000);
    setClock(timestamp);
    setDay(localDay(initial));
    setTime(initial.toTimeString().slice(0, 5));
    setOpen(true);
  }
  return <>
    <button className="checkout-row" type="button" aria-haspopup="dialog" onClick={edit}>
      <span className="checkout-symbol"><Clock3 size={20}/></span>
      <span><small>{t("deliveryTime")}</small><strong>{value && Number.isFinite(Date.parse(value))
        ? new Date(value).toLocaleString(locale, {dateStyle:"medium", timeStyle:"short"}) : t("asSoonAsPossible")}</strong></span>
      <ChevronRight size={18} />
    </button>
    <AnimatePresence initial={false}>{value && <motion.div initial={reduce ? false : {height:0,opacity:0}} animate={{height:"auto",opacity:1}}
      exit={reduce ? undefined : {height:0,opacity:0}} className="overflow-hidden">
      <Button type="button" variant="ghost" onPress={() => onChange("")}>{t("removeSchedule")}</Button>
    </motion.div>}</AnimatePresence>
    {open && <BottomSheet title={t("schedule")} closeLabel={t("close")} fitContent onClose={() => setOpen(false)}>
      {close => <div className="checkout-picker">
        <strong>{new Date(day + "T12:00").toLocaleDateString(locale, { month: "long", year: "numeric" })}</strong>
        <div className="flex gap-2 overflow-x-auto py-2 [scrollbar-width:none]">
          {dates.map(date => {
            const key = localDay(date);
            return <motion.button type="button" key={key} aria-label={date.toLocaleDateString(locale, {dateStyle:"full"})} aria-pressed={day === key}
              className="grid shrink-0 justify-items-center rounded-full px-3 py-2 bg-surface-secondary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              whileTap={reduce ? undefined : {scale:0.95}} onClick={() => setDay(key)}>
              <small>{date.toLocaleDateString(locale, {weekday:"short"})}</small>{date.getDate()}
            </motion.button>;
          })}
        </div>
        <label className="grid gap-2">{t("orderDate")}<input className="rounded-xl bg-surface-secondary p-3" type="date"
          min={localDay(now)} max={localDay(lastDay)} value={day} onChange={e => setDay(e.target.value)} /></label>
        <label className="grid gap-2">{t("orderTime")}<input className="rounded-xl bg-surface-secondary p-3" type="time" value={time} onChange={e => setTime(e.target.value)} /></label>
      <Button fullWidth isDisabled={!(draft.getTime() > clock) || day > localDay(lastDay)} onPress={() => {
        const timestamp = Date.now();
        if (draft.getTime() > timestamp && day <= localDay(lastDay)) { onChange(draft.toISOString()); close(); }
        else setClock(timestamp);
      }}>{t("save")}</Button>
      </div>}
    </BottomSheet>}
  </>;
}
