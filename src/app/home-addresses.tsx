"use client";

import { Button, Sheet } from "@heroui/react";
import { MapPin } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import "./profile/settings.css";
import { useEffect, useState } from "react";
import { SavedAddressRow } from "./profile/address-payment";
import { useAddresses } from "./profile/use-addresses";
import { useProfileValue } from "./profile/profile-data";

export function HomeAddresses() {
  const t = useTranslations("Application");
  const [open, setOpen] = useState(false);
  const { items: addresses } = useAddresses();
  const [id, select] = useProfileValue("delivery-address-id", "");
  const active = addresses.find(entry => entry.id === id) ?? addresses[0];
  return <><Button size="sm" variant="secondary" className="min-w-0 rounded-full" onPress={() => setOpen(true)}>
    <MapPin size={14}/><span className="truncate">{active?.name ?? t("checkout.selectAddress")}</span></Button>
    <Sheet placement="bottom" isOpen={open} onOpenChange={value => setOpen(value)}><Sheet.Backdrop><Sheet.Content className="mx-auto max-w-(--app-width)"><Sheet.Dialog>
      <Sheet.Handle/><Sheet.CloseTrigger/><Sheet.Header><Sheet.Heading>{t("checkout.selectAddress")}</Sheet.Heading></Sheet.Header>
      <Sheet.Body style={{paddingBottom:"calc(1.5rem + env(safe-area-inset-bottom))"}} className="saved-address-list settings-list overflow-y-auto" data-lenis-prevent>{addresses.length ? addresses.map(entry =>
        <SavedAddressRow key={entry.id} item={entry} selected={active?.id === entry.id} onPress={() => {
          if (entry.id === active?.id) return;
          select(entry.id);
        }} />) : t("settings.emptyAddress")}
      </Sheet.Body>
    </Sheet.Dialog></Sheet.Content></Sheet.Backdrop></Sheet></>;
}
