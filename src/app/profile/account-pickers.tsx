import { getLocalTimeZone, parseDate, today } from "@internationalized/date";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { DatePicker, PickerField } from "@/components/ui/pickers";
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
    <PickerField label={t("birth")} value={date} icon={CalendarDays}
      placeholder={locale.startsWith("de") ? "tt / mm / jjjj" : "mm / dd / yyyy"}
      open={sheet === "birth"} onOpen={() => setSheet("birth")} />
    <PickerField label={t("gender")} value={t(selected)} icon={ChevronDown}
      open={sheet === "gender"} onOpen={() => setSheet("gender")} />
    {sheet && <BottomSheet fitContent title={t(sheet)} closeLabel={checkout("close")} onClose={() => setSheet(null)}>
      {close => sheet === "gender"
        ? <div className="gender-choices">
            {genders.map(option => <button key={option} type="button" aria-pressed={option === selected}
              onClick={() => { update("gender", option); close(); }}>
              {t(option)}
              <span>{option === selected && <Check size={15} strokeWidth={3} aria-hidden />}</span>
            </button>)}
          </div>
        : <DatePicker initial={parseDate(birth || "2000-06-15")} clearable={!!birth}
            min={parseDate(birth && birth < "1900-01-01" ? birth : "1900-01-01")}
            max={today(getLocalTimeZone())} onDone={value => { update("birth", value); close(); }} />}
    </BottomSheet>}
  </>;
}
