"use client";

import { Button } from "@heroui/react";
import { fromDate, getLocalTimeZone, parseDate, parseTime, toCalendarDate, type CalendarDate } from "@internationalized/date";
import { CalendarDays, ChevronRight, Clock3 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { DateWheel } from "./date-wheel";
import { DatePicker, PickerField } from "./pickers";
import { BottomSheet } from "./xevrion-stacked-drawer";

const scheduleHorizon = 91;

export function ScheduleOrder({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const locale = useLocale();
  const t = useTranslations("Application.checkout");
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  return <>
    <button className="checkout-row" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <span className="checkout-symbol"><Clock3 size={20}/></span>
      <span><small>{t("deliveryTime")}</small><strong>{value && Number.isFinite(Date.parse(value))
        ? new Date(value).toLocaleString(locale, {dateStyle:"medium", timeStyle:"short"}) : t("asSoonAsPossible")}</strong></span>
      <ChevronRight size={18} />
    </button>
    <AnimatePresence initial={false}>{value && <motion.div initial={reduce ? false : {height:0,opacity:0}} animate={{height:"auto",opacity:1}}
      exit={reduce ? undefined : {height:0,opacity:0}} className="overflow-hidden">
      <Button type="button" variant="ghost" onPress={() => onChange("")}>{t("removeSchedule")}</Button>
    </motion.div>}</AnimatePresence>
    {open && <BottomSheet title={t("schedule")} className="schedule-sheet" closeLabel={t("close")} fitContent onClose={() => setOpen(false)}>
      {close => <ScheduleEditor value={value} onSave={iso => { onChange(iso); close(); }} />}
    </BottomSheet>}
  </>;
}

function ScheduleEditor({ value, onSave }: { value: string; onSave: (iso: string) => void }) {
  const locale = useLocale();
  const t = useTranslations("Application.checkout");
  const reduce = useReducedMotion();
  const zone = getLocalTimeZone();
  const [clock, setClock] = useState(Date.now);
  const [initial] = useState(() => new Date(Date.parse(value) > clock ? value : clock + 3600000));
  const [day, setDay] = useState(() => toCalendarDate(fromDate(initial, zone)));
  const [time, setTime] = useState(() => initial.toTimeString().slice(0, 5));
  const [picker, setPicker] = useState<"orderDate" | "orderTime" | null>(null);
  const today = toCalendarDate(fromDate(new Date(clock), zone));
  const lastDay = today.add({ days: scheduleHorizon });
  const localDateTime = day.toString() + "T" + time;
  const draft = new Date(localDateTime);
  // A local time skipped by daylight saving must not silently become a later delivery.
  const valid = draft.getTime() > clock && day.compare(lastDay) <= 0 && draft.toTimeString().slice(0, 5) === time;
  const offset = Math.max(0, day.compare(today));
  const weekStart = offset >= scheduleHorizon - 6 ? scheduleHorizon - 6 : Math.floor(offset / 7) * 7;
  const dates = Array.from({ length: 7 }, (_, index) => today.add({ days: weekStart + index }));
  const months = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const formatDay = (date: CalendarDate, options: Intl.DateTimeFormatOptions) => date.toDate(zone).toLocaleDateString(locale, options);
  const displayTime = new Date(localDateTime + "Z").toLocaleTimeString(locale, { timeStyle: "short", timeZone: "UTC" });

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  return <>
    <div className="checkout-picker">
      <strong>{months.formatRange(dates[0].toDate(zone), dates[6].toDate(zone))}</strong>
      <div className="schedule-days">
        {dates.map(date => (
          <motion.button type="button" key={date.toString()} aria-label={formatDay(date, { dateStyle: "full" })}
            aria-pressed={day.compare(date) === 0} whileTap={reduce ? undefined : { scale: .94 }} onClick={() => setDay(date)}>
            <small>{formatDay(date, { weekday: "short" })}</small>{date.day}
          </motion.button>
        ))}
      </div>
      <PickerField label={t("orderDate")} icon={CalendarDays} value={formatDay(day, { dateStyle: "long" })}
        open={picker === "orderDate"} onOpen={() => setPicker("orderDate")} />
      <PickerField label={t("orderTime")} icon={Clock3} value={displayTime}
        open={picker === "orderTime"} onOpen={() => setPicker("orderTime")} />
      {!valid && <p role="alert">{t("chooseFutureTime")}</p>}
      <Button fullWidth type="button" isDisabled={!valid} onPress={() => {
        const timestamp = Date.now();
        if (valid && draft.getTime() > timestamp) onSave(draft.toISOString());
        else setClock(timestamp);
      }}>{t("save")}</Button>
    </div>
    {picker && <BottomSheet title={t(picker)} className="schedule-sheet" closeLabel={t("close")} fitContent onClose={() => setPicker(null)}>
      {close => picker === "orderDate"
        ? <DatePicker min={today} max={lastDay} initial={day}
            onDone={value => { setDay(parseDate(value)); close(); }} />
        : <TimePicker initial={time} onDone={value => { setTime(value); close(); }} />}
    </BottomSheet>}
  </>;
}

const digits = Array.from({ length: 60 }, (_, n) => String(n).padStart(2, "0"));

function TimePicker({ initial, onDone }: { initial: string; onDone: (time: string) => void }) {
  const t = useTranslations("Application.checkout");
  const locale = useLocale();
  const twelveHour = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hour12;
  const [time, setTime] = useState(() => parseTime(initial));
  const period = time.hour >= 12 ? 1 : 0;
  return <>
    <div className="picker-wheels time-wheels">
      <DateWheel label={t("hour")} min={twelveHour ? 1 : 0} max={twelveHour ? 12 : 23}
        value={twelveHour ? time.hour % 12 || 12 : time.hour} names={twelveHour ? undefined : digits}
        onChange={hour => setTime(prev => prev.set({ hour: twelveHour ? hour % 12 + period * 12 : hour }))} />
      <span aria-hidden>:</span>
      <DateWheel label={t("minute")} min={0} max={59} value={time.minute} names={digits}
        onChange={minute => setTime(prev => prev.set({ minute }))} />
      {twelveHour && <DateWheel label={t("dayPeriod")} min={0} max={1} value={period} names={["AM", "PM"]}
        onChange={next => setTime(prev => prev.set({ hour: prev.hour % 12 + next * 12 }))} />}
    </div>
    <Button type="button" fullWidth className="mt-5" onPress={() => onDone(time.toString().slice(0, 5))}>{t("doneEditing")}</Button>
  </>;
}
