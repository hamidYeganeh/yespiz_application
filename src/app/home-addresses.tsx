"use client";

import { Button } from "@heroui/react";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { addressLine, SavedAddressRow } from "./profile/address-payment";
import { useAddresses } from "./profile/use-addresses";
import { useProfileValue } from "./profile/profile-data";
import "./profile/settings.css";

export function HomeAddresses() {
  const t = useTranslations("Application");
  const [open, setOpen] = useState(false);
  const { items: addresses, ready } = useAddresses();
  const [id, select, selectionReady] = useProfileValue("delivery-address-id", "");
  const active = addresses.find(entry => entry.id === id) ?? addresses[0];
  const label = active ? addressLine(active) : t("checkout.selectAddress");

  return <>
    <Button size="sm" variant="secondary" className="home-address min-w-0 rounded-full"
      aria-haspopup="dialog" aria-expanded={open} onPress={() => setOpen(true)}>
      <MapPin size={14} className="shrink-0" />
      <span className="truncate">{ready && selectionReady ? label : "…"}</span>
    </Button>
    {open && <BottomSheet fitContent title={t("profile.address")} closeLabel={t("checkout.close")}
      className="home-address-sheet" onClose={() => setOpen(false)}>
      {close => <>
        <div className="saved-address-list settings-list">
          {addresses.length ? addresses.map(entry =>
            <SavedAddressRow key={entry.id} item={entry} selected={active?.id === entry.id} onPress={() => {
              select(entry.id);
              close();
            }} />
          ) : <p className="text-sm text-muted">{t("settings.emptyAddress")}</p>}
        </div>
        <Link className="button button--primary mt-4 min-h-12 w-full" href="/profile/address/">
          {t("settings.manageAddresses")}
        </Link>
      </>}
    </BottomSheet>}
  </>;
}
