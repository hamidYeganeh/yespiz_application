import { Button } from "@heroui/react";
import { getLocalTimeZone, parseDate, today } from "@internationalized/date";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { DateWheel } from "./date-wheel";
import "./account-pickers.css";

const genders = ["male", "female", "unspecified"] as const;
type Field = "gender" | "birth";
type PickerProps = {
  gender: string;
  birth: string;
  update: (key: Field, value: string) => void;
};

export function AccountPickers({ birth, gender, update }: PickerProps) {
  const t = useTranslations("Application.settings");
  const checkout = useTranslations("Application.checkout");
  const locale = useLocale();
  const [sheet, setSheet] = useState<Field | null>(null);
  const date = birth && parseDate(birth).toDate("UTC").toLocaleDateString(locale, {
    month: "2-digit", day: "2-digit", year: "numeric", timeZone: "UTC",
  });
  const selected = genders.find(option => option === gender) ?? "unspecified";

  return <>
    <label>{t("birth")}
      <button type="button" className="glass-field account-picker" aria-haspopup="dialog"
        aria-label={date ? t("birth") + ", " + date : t("birth")}
        aria-expanded={sheet === "birth"} onClick={() => setSheet("birth")}>
        {date || <span className="text-muted">{locale.startsWith("de") ? "tt / mm / jjjj" : "mm / dd / yyyy"}</span>}
        <CalendarDays size={17} aria-hidden />
      </button>
    </label>
    <label>{t("gender")}
      <button type="button" className="glass-field account-picker" aria-haspopup="dialog"
        aria-label={t("gender") + ", " + t(selected)}
        aria-expanded={sheet === "gender"} onClick={() => setSheet("gender")}>
        {t(selected)}<ChevronDown size={18} aria-hidden />
      </button>
    </label>
    {sheet && <BottomSheet fitContent title={t(sheet)} closeLabel={checkout("close")} onClose={() => setSheet(null)}>
      {close => sheet === "gender"
        ? <div className="gender-choices">
            {genders.map(option => <button key={option} type="button" aria-pressed={option === selected}
              onClick={() => { update("gender", option); close(); }}>
              {t(option)}
              <span>{option === selected && <Check size={15} strokeWidth={3} aria-hidden />}</span>
            </button>)}
          </div>
        : <BirthPicker birth={birth} onDone={value => { update("birth", value); close(); }} />}
    </BottomSheet>}
  </>;
}

function BirthPicker({ birth, onDone }: { birth: string; onDone: (value: string) => void }) {
  const t = useTranslations("Application.settings");
  const locale = useLocale();
  const [limit] = useState(() => today(getLocalTimeZone()));
  // Keep options visible on both sides of each wheel when the field is empty.
  const [date, setDate] = useState(() => parseDate(birth || "2000-06-15"));
  const firstYear = birth ? Math.min(1900, parseDate(birth).year) : 1900;
  const months = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale, { month: "long" });
    return Array.from({ length: 12 }, (_, index) => formatter.format(new Date(2000, index, 1)));
  }, [locale]);
  const currentYear = date.year === limit.year;
  const lastDay = currentYear && date.month === limit.month ? limit.day : date.calendar.getDaysInMonth(date);

  function change(field: "year" | "month" | "day", value: number) {
    setDate(previous => {
      // CalendarDate also constrains the day when changing month or leap year.
      const next = previous.set({ [field]: value });
      return next.compare(limit) > 0 ? limit : next;
    });
  }

  return <>
    <div className="birth-wheels">
      <DateWheel label={t("month")} min={1} max={currentYear ? limit.month : 12} value={date.month}
        names={months} onChange={value => change("month", value)} />
      <DateWheel label={t("day")} min={1} max={lastDay} value={date.day} onChange={value => change("day", value)} />
      <DateWheel label={t("year")} min={firstYear} max={limit.year}
        value={date.year} onChange={value => change("year", value)} />
    </div>
    <div className="mt-5 flex gap-3">
      {birth && <Button type="button" variant="secondary" className="h-14 rounded-full px-6" onPress={() => onDone("")}>{t("clearDate")}</Button>}
      <Button type="button" className="h-14 flex-1 rounded-full" onPress={() => onDone(date.toString())}>{t("confirmDate")}</Button>
    </div>
  </>;
}
