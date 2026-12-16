"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Tabs } from "@heroui/react";
import { Check } from "lucide-react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { SlidingTabList } from "@/components/ui/sliding-tabs";
import { defaults, groups, toggle, type Filters, type Group } from "./menu-filters";

export function MenuFilterSheet({ filters, onApply, onClose }: {
  filters: Filters;
  onApply: (next: Filters) => void;
  onClose: () => void;
}) {
  const t = useTranslations("Application.browse");
  const dish = useTranslations("Application.menu");
  const [draft, setDraft] = useState(filters);
  const [section, setSection] = useState<Group>("sort");
  const multiple = section === "cuisines";

  return <BottomSheet fitContent title={t("filter")} closeLabel={dish("close")}
    className="menu-filter-sheet" onClose={onClose}>
    {close => <>
      <Tabs selectedKey={section} onSelectionChange={key => setSection(key as Group)}>
        <SlidingTabList value={section} label={t("filter")} className="menu-filter-tabs"
          items={[["sort", t("sort")], ["cuisines", t("cuisines")]]}>
          <fieldset className="menu-filter-options">
            <legend className="sr-only">{t(section)}</legend>
            {groups[section].map(value => {
              const checked = multiple ? draft.cuisines.includes(value) : draft.sort === value;
              return <label key={value}>
                <input className="sr-only" type={multiple ? "checkbox" : "radio"} name={section}
                  checked={checked} onChange={() => setDraft(current => multiple
                    ? { ...current, cuisines: toggle(current.cuisines, value) }
                    : { ...current, sort: value })} />
                {t(value)}
                <span aria-hidden="true">{checked && <Check size={15} strokeWidth={3} />}</span>
              </label>;
            })}
          </fieldset>
        </SlidingTabList>
      </Tabs>
      <footer>
        <Button variant="secondary" onPress={() => setDraft(defaults)}>{t("reset")}</Button>
        <Button onPress={() => { onApply(draft); close(); }}>{t("apply")}</Button>
      </footer>
    </>}
  </BottomSheet>;
}
