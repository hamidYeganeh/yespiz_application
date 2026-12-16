"use client";
import { Accordion, Card, Tabs } from "@heroui/react";
import { SlidingTabList } from "@/components/ui/sliding-tabs";
import { useState } from "react";
import { Icon } from "@/shared/icons/icon";
import { useTranslations } from "next-intl";
import Link from "next/link";


const channels = [["customer","headphone-1","/profile/help/chat"], ["home","globe","/"]] as const;
const topics = ["about","pay","cancelOrder","deleteAccount","exit"] as const;
export function Help() {
  const t = useTranslations("Application.settings");

  const [tab, setTab] = useState("faq");
  return <Tabs selectedKey={tab} onSelectionChange={key => setTab(String(key))} className="help-center">
    <SlidingTabList value={tab} label={t("contact")} className="help-tab-list"
      items={[["faq", t("faq")], ["contact", t("contact")]]}
      panelClassName={tab === "contact" ? "settings-list" : undefined}>
      {tab === "faq" ? <>
        <h2 className="sr-only">{t("faq")}</h2>
        <Accordion defaultExpandedKeys={["about"]} className="settings-list" hideSeparator>
          {topics.map(k => <Accordion.Item key={k} id={k} className="help-topic">
            <Accordion.Heading><Accordion.Trigger>{t(k)}<Accordion.Indicator /></Accordion.Trigger></Accordion.Heading>
            <Accordion.Panel><Accordion.Body>
              {t(`${k}Answer`)}
              {k === "about" && <a className="mt-2 block text-xs text-muted underline" href="https://lordicon.com/">
                Animated icon by Lordicon.com
              </a>}
            </Accordion.Body></Accordion.Panel>
          </Accordion.Item>)}
        </Accordion>
      </> : channels.map(([k,icon,url]) => {
        const label = k === "customer" ? t(k) : t("backToHome");
        const content = <><span className="contact-icon"><Icon name={icon} /></span><span className="grow">{label}</span></>;
        return <Card key={k} className="contact-card">{url
          ? <Link className="settings-card" href={url}>{content}<Icon name="chevron-right" /></Link>
          : <div className="settings-card">{content}<small>{t("unavailable")}</small></div>}</Card>;
      })}
    </SlidingTabList>
  </Tabs>;
}
