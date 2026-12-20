"use client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { Button, Input } from "@heroui/react";
import Image from "next/image";
import { ChevronDown, MapPin, Pencil, Trash2 } from "lucide-react";
import { Icon } from "@/shared/icons/icon";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { useProfileValue } from "./profile-data";

import { CardSheet } from "../../components/ui/card-sheet";
import { AddressPin } from "./address-pin";
import { kitchenFor, type Point } from "./delivery-area";
import { useAddresses } from "./use-addresses";
import { EmptyArt } from "../components/empty-art";

type AddressField = keyof typeof addressAutocomplete;
const addressAutocomplete = {
  unit: "address-line2", city: "address-level2", region: "address-level1",
  postalCode: "postal-code", country: "country-name", deliveryNotes: "off",
};
export type Address = { id: string; name: string; line: string; point?: Point } & Partial<Record<AddressField, string>>;

const extraFields = ["unit", "region", "country", "deliveryNotes"] as const;

export function AddressForm({initial, onSave, onDelete, error}: {
  initial: Address;
  onSave: (address: Address) => void;
  onDelete?: () => void;
  error?: string;
}) {
  const t = useTranslations("Application.settings");
  const [editing, edit] = useState(initial);
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const summary = extraFields.map(key => editing[key]?.trim()).filter(Boolean).join(" · ");
  function field(key: AddressField) {
    return <label key={key} data-field={key}>{t(key)}
      <Input autoComplete={addressAutocomplete[key]} value={editing[key] ?? ""}
        onChange={e => edit({...editing, [key]: e.target.value})} />
    </label>;
  }
  const basicFields = <>
    <label>{t("addressName")}<Input required value={editing.name} onChange={e => edit({...editing,name:e.target.value})} /></label>
    <label>{t("street")}<Input required autoComplete="address-line1" value={editing.line} onChange={e => edit({...editing,line:e.target.value})} /></label>
  </>;
  const valid = Boolean(editing.name.trim() && editing.line.trim() && kitchenFor(editing.point));
  return <form className="settings-form" onSubmit={event => { event.preventDefault(); if (valid) onSave(editing); }}>
    <div className="address-fields">
      <AddressPin point={editing.point} onChange={point => edit(current => ({ ...current, point }))} />
      {basicFields}
      <div className="address-pair">{field("city")}{field("postalCode")}</div>
      <div>
        <button type="button" className="address-more" aria-expanded={expanded} aria-controls={detailsId}
          onClick={() => setExpanded(!expanded)}>
          <span>{t("moreAddressDetails")}
            {!expanded && <small>{summary || t("addressDetailsHint")}</small>}
          </span>
          <ChevronDown size={18} aria-hidden />
        </button>
        <div id={detailsId} className="address-extras" inert={!expanded}>
          <div>
            {field("unit")}
            <div className="address-pair">{field("region")}{field("country")}</div>
            {field("deliveryNotes")}
          </div>
        </div>
      </div>
    </div>
    {error && <p role="alert">{error}</p>}
    <footer className="settings-action">
      {onDelete && <Button type="button" isIconOnly variant="danger" className="address-delete"
        aria-haspopup="dialog" aria-label={t("deleteAddress")} onPress={onDelete}>
        <Trash2 size={20} aria-hidden />
      </Button>}
      <Button type="submit" isDisabled={!valid}>{t("save")}</Button>
    </footer>
  </form>;
}
export function addressLine(item: Address) {
  return [item.line, item.unit, item.city, item.postalCode, item.country].filter(Boolean).join(", ");
}

export function SavedAddressRow({ item, onPress, selected, editable }: { item: Address; onPress: () => void; selected?: boolean; editable?: boolean }) {
  return <button type="button" className="settings-card" onClick={onPress} aria-pressed={selected} aria-haspopup={editable ? "dialog" : undefined}>
    <span className="setting-icon">{editable ? <MapPin size={20} /> : <Icon name="map-pin-1" />}</span>
    <span className="min-w-0 grow text-start"><strong>{item.name}</strong><small>{addressLine(item)}</small></span>
    {editable ? <Pencil size={17} aria-hidden /> : <Icon name={selected ? "check" : "chevron-right"} />}
  </button>;
}

export function AddressBook() {
  const t = useTranslations("Application.settings");
  const checkout = useTranslations("Application.checkout");
  const { items, save, remove, ready } = useAddresses();
  const [editing, edit] = useState<Address | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  if (!ready) return <LoadingSkeleton />;
  return <><ul className="settings-list address-book">{items.map(item => <li key={item.id}>
    <SavedAddressRow editable item={item} onPress={() => edit(item)} />
  </li>)}</ul>
    {!items.length && <div className="settings-empty"><EmptyArt name="address" /><h2>{t("emptyAddress")}</h2><p>{t("addressHint")}</p></div>}
    <footer className="settings-action">
      <Button aria-haspopup="dialog" aria-expanded={editing?.id === ""}
        onPress={() => edit({ id: "", name: "", line: "" })}>{t("addAddress")}</Button>
    </footer>
    {editing && <BottomSheet fitContent title={editing.id ? checkout("editAddress") : t("addAddress")}
      closeLabel={checkout("close")} className="address-drawer"
      onClose={() => { edit(null); setConfirmDelete(false); setError(""); }}>
      {close => <>
        <AddressForm initial={editing} error={confirmDelete ? undefined : error}
          onDelete={editing.id ? () => { setError(""); setConfirmDelete(true); } : undefined}
          onSave={async address => {
            try {
              await save({ ...address, id: address.id || crypto.randomUUID() });
              close();
            } catch {
              setError(checkout("addressSaveError"));
            }
          }} />
        {confirmDelete && <BottomSheet fitContent title={t("deleteAddress")} closeLabel={checkout("close")}
          className="address-confirm" onClose={() => { setConfirmDelete(false); setError(""); }}>
          {dismiss => <>
            <p>{t("deleteAddressPrompt", { name: editing.name })}</p>
            {error && <p role="alert">{error}</p>}
            <footer className="settings-action">
              <Button variant="secondary" onPress={dismiss}>{t("cancel")}</Button>
              <Button variant="danger" onPress={async () => {
                try {
                  await remove(editing.id);
                  dismiss();
                  close();
                } catch {
                  setError(t("saveError"));
                }
              }}>{t("delete")}</Button>
            </footer>
          </>}
        </BottomSheet>}
      </>}
    </BottomSheet>}
  </>;
}

export const wallets = ["Klarna", "Google Pay", "Apple Pay", "Stripe", "PayPal"];
export const defaultCards = ["8395","4679","2766","3892"];
export function PaymentMark({ value }: { value: string }) {
  const image = ({"Google Pay":"google","Apple Pay":"apple","PayPal":"paypal"} as Record<string,string>)[value];
  if (image) return <Image width={34} height={32} className={"payment-mark" + (image === "apple" ? " apple-mark" : "")} alt="" src={"/profile/"+image+".png"} />;
  if (value === "Klarna" || value === "Stripe") return <span aria-hidden className="payment-wordmark rounded-lg px-2 py-1 font-black" style={{background:value==="Klarna"?"#ffb3c7":"#635bff",color:value==="Klarna"?"black":"white"}}>{value==="Klarna"?"K.":"stripe"}</span>;
  return <Icon name="credit-card"/>;
}
export function Payments() {
  return <DemoPayments />;
}

function DemoPayments() {
  const t = useTranslations("Application.settings");
  const [cards, save, ready] = useProfileValue<string[]>("cards", defaultCards);
  const [adding, setAdding] = useState(false);
  if (!ready) return <LoadingSkeleton />;
  return <><ul className="settings-list">{[...wallets,...cards].map((value,i) => <li className="settings-card" key={i}>
    <PaymentMark value={value}/><strong>{i < wallets.length ? value : "•••• " + value}</strong>
  </li>)}</ul><footer className="settings-action"><Button aria-haspopup="dialog" aria-expanded={adding} onPress={() => setAdding(true)}>{t("addCard")}</Button></footer>
    <CardSheet open={adding} close={()=>setAdding(false)} save={lastFour => save([...new Set([...cards,lastFour])])}/></>;
}
