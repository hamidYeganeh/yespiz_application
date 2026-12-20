import { Button } from "@heroui/react";
import type { CalendarDate } from "@internationalized/date";
import type { LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { DateWheel } from "./date-wheel";
import "./pickers.css";

export function PickerField({ label, value, placeholder, icon: Icon, open, onOpen }: {
  label: string;
  value: string;
  placeholder?: string;
  icon: LucideIcon;
  open: boolean;
  onOpen: () => void;
}) {
  return <label>{label}
    <button type="button" className="glass-field account-picker" aria-haspopup="dialog"
      aria-label={value ? label + ", " + value : label} aria-expanded={open} data-open={open} onClick={onOpen}>
      {value || <span className="text-muted">{placeholder}</span>}
      <Icon size={18} aria-hidden />
    </button>
  </label>;
}

export function DatePicker({ initial, min, max, clearable, onDone }: {
  initial: CalendarDate;
  min: CalendarDate;
  max: CalendarDate;
  clearable?: boolean;
  onDone: (value: string) => void;
}) {
  const t = useTranslations("Application.settings");
  const locale = useLocale();
  const constrain = (day: CalendarDate) => day.compare(min) < 0 ? min : day.compare(max) > 0 ? max : day;
  const [draft, setDraft] = useState(initial);
  const date = constrain(draft);
  const firstMonth = date.year === min.year ? min.month : 1;
  const lastMonth = date.year === max.year ? max.month : 12;
  const firstDay = date.year === min.year && date.month === min.month ? min.day : 1;
  const lastDay = date.year === max.year && date.month === max.month ? max.day : date.calendar.getDaysInMonth(date);
  const months = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale, { month: "long" });
    return Array.from({ length: 12 }, (_, index) => formatter.format(new Date(2000, index, 1)));
  }, [locale]);

  function change(field: "year" | "month" | "day", value: number) {
    // CalendarDate also constrains the day when changing month or leap year.
    setDraft(previous => constrain(previous).set({ [field]: value }));
  }

  return <>
    <div className="picker-wheels">
      <DateWheel key={"month-" + firstMonth} label={t("month")} min={firstMonth} max={lastMonth}
        value={date.month} names={months.slice(firstMonth - 1)} onChange={value => change("month", value)} />
      <DateWheel key={"day-" + firstDay} label={t("day")} min={firstDay} max={lastDay}
        value={date.day} onChange={value => change("day", value)} />
      <DateWheel label={t("year")} min={min.year} max={max.year} value={date.year} onChange={value => change("year", value)} />
    </div>
    <div className="mt-5 flex gap-3">
      {clearable && <Button type="button" variant="secondary" className="h-14 rounded-full px-6" onPress={() => onDone("")}>{t("clearDate")}</Button>}
      <Button type="button" className="h-14 flex-1 rounded-full" onPress={() => onDone(date.toString())}>{t("confirmDate")}</Button>
    </div>
  </>;
}
