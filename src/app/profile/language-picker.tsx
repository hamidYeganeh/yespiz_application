"use client";

import { Radio, RadioGroup } from "@heroui/react";
import Image from "next/image";
import { useDemoLocale } from "../components/demo-locale";
import { isLocale, locales, type Locale } from "@/shared/i18n/locales";

const languages = {
  en: { name: "English (US)", flag: "us" },
  "de-AT": { name: "Deutsch (Österreich)", flag: "at" },
} satisfies Record<Locale, { name: string; flag: string }>;

export function LanguagePicker({ label, onSelect }: { label: string; onSelect: () => void }) {
  const { locale, setLocale } = useDemoLocale();
  return (
    <RadioGroup className="locale-list" name="language" aria-label={label} value={locale}
      onChange={value => {
        if (!isLocale(value) || value === locale) return;
        setLocale(value);
        onSelect();
      }}>
      {locales.map((value, index) => (
        <Radio key={value} value={value} style={{ animationDelay: `${index * 55}ms` }} className="locale-radio">
          <Radio.Content>
            <Image src={`/profile/flag-${languages[value].flag}.svg`} width={32} height={22} alt="" unoptimized />
            <span lang={value}>{languages[value].name}</span>
            <Radio.Control><Radio.Indicator /></Radio.Control>
          </Radio.Content>
        </Radio>
      ))}
    </RadioGroup>
  );
}
