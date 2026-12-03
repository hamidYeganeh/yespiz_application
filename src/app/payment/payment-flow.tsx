"use client";
import { OpenPaymentApp } from "./open-payment-app";

import { signInHref } from "@/lib/sign-in-return";

import { offerCode, offerAmount, checkoutOfferDraft } from "./discount";
import type { StoredOrder } from "../orders/order-data";
import { addTransitionType, useEffect, useRef, useState, useSyncExternalStore, startTransition } from "react";
import { SlidingNumber } from "@animate-ui/react/primitives/texts/sliding-number";
import { Button, Card, Input } from "@heroui/react";
import {
  Icon as AppIcon,
  QrCode,
  CalendarDays,
  ShoppingBag,
  ShoppingBasket,
  PackageOpen,
  MapPin,
  Pencil,
  BadgePercent,
  CreditCard,
  Check,
  Plus,
  X,
} from "@/shared/icons/icon";
import Image from "next/image";
import { ButtonLink } from "../components/button-link";
import { useRouter } from "next/navigation";
import { useTranslations, useFormatter, useLocale } from "next-intl";
import { playUiSound } from "../ui-sounds";
import { PageTransition } from "../components/page-transition";
import { menu } from "../menu/[id]/catalog";
import { ScheduleOrder } from "../../components/ui/calendar-widget";
import { useProfileValue } from "../profile/profile-data";
import { previousAppPath } from "../components/back-link";
import { MenuCard } from "../menu/menu-card";
import { catalogImage, catalogUnitPrice, useLiveCatalogState } from "../menu/live-catalog";
import { DishOptions } from "../menu/[id]/customize";
import { RollingCounter } from "../components/rolling-counter";
import { maxBasketLines, maxLineQuantity } from "../../lib/basket-limits";
import { configuredBasketKey, readBasket, readConfiguredBasket, saveConfiguredBasket } from "./cart";
import "../profile/settings.css";
import { defaultCards, wallets, addressLine, AddressForm, SavedAddressRow } from "../profile/address-payment";
import { useAddresses } from "../profile/use-addresses";
import "../profile/settings.css";
import "./checkout.css";

import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

type CheckoutQuote = { total: number; subtotal: number; discount: number; deliveryFee: number; tax?: number; etaMinutes: number; revision: string;
  lines: { id: string; name: string; quantity: number; unitPrice: number; size?: string; toppings: string[]; removed: string[]; baseAllergens?: string[] }[] };

type Screen = "items" | "delivery" | "address" | "payment" | "done";
type Receipt = {
  approved: boolean;
  reference: string;
  date: Date;
  subtotal: number;
  discount: number;
  total: number;
};

const empty = () => "";
const snapshot = () => localStorage.getItem("yespiz-basket") ?? "{}";
const configuredSnapshot = () => localStorage.getItem(configuredBasketKey) ?? "[]";
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}

function PaymentAmount({
  value,
  reserve,
  currency,
}: {
  value: number;
  reserve: number;
  currency: Intl.NumberFormat;
}) {
  const parts = currency.formatToParts(value);
  const group = currency
    .formatToParts(10000)
    .find((part) => part.type === "group")?.value;
  return (
    <span className="payment-number">
      <span className="payment-number-space" aria-hidden="true">
        {currency.format(reserve)}
      </span>
      <span className="payment-number-value" aria-hidden="true">
        {parts.map((part, i) => {
          if (
            part.type === "integer" &&
            !parts.slice(0, i).some((previous) => previous.type === "integer")
          ) {
            return (
              <SlidingNumber
                key="digits"
                number={value}
                decimalPlaces={
                  parts.find((p) => p.type === "fraction")?.value.length ?? 0
                }
                decimalSeparator={
                  parts.find((p) => p.type === "decimal")?.value
                }
                thousandSeparator={group}
              />
            );
          }
          return part.type === "currency" || part.type === "literal"
            ? part.value
            : null;
        })}
      </span>
      <span className="sr-only">{currency.format(value)}</span>
    </span>
  );
}



export function PaymentFlow() {
  const t = useTranslations("Application.checkout");
  const dish = useTranslations("Application.menu");
  const format = useFormatter();
  const locale = useLocale();
  const german = locale.startsWith("de");
  const online = false;
  const [disconnected, setDisconnected] = useState(false);
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const money = (value: number, reserve = value) => (
    <PaymentAmount value={value} reserve={reserve} currency={currency} />
  );
  const router = useRouter();
  const stored = useSyncExternalStore(subscribe, snapshot, empty);
  const configuredStored = useSyncExternalStore(subscribe, configuredSnapshot, empty);
  const configured = configuredStored ? readConfiguredBasket() : [];
  const basket = stored ? readBasket() : {};
  const entries = menu.filter((item) => basket[item.id]);
  const { items: liveMenu, failed: menuFailed, retry: retryMenu } = useLiveCatalogState(true);
  const [editingLine, setEditingLine] = useState("");
  const catalogById = new Map(liveMenu?.map(item => [item.id, item]));
  const blockedItems = liveMenu ? entries.filter(item => !catalogById.get(item.id)?.available) : [];
  const blockedLines = liveMenu ? configured.filter(line => {
    const item = catalogById.get(line.id);
    return !item?.available || (line.size && !item.sizes.some(option => option.id === line.size)) ||
      line.toppings.some(id => !item.addOns.some(option => option.id === id)) ||
      line.removed.some(ingredient => !item.removable.includes(ingredient));
  }) : [];
  const hasUnavailableItems = blockedItems.length > 0 || blockedLines.length > 0;
  const [screen, setScreen] = useState<Screen>("items");
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousScreen = useRef(screen);
  useEffect(() => {
    if (previousScreen.current === screen) return;
    previousScreen.current = screen;
    stepHeading.current?.focus({ preventScroll: true });
  }, [screen]);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const settings = useTranslations("Application.settings");
  const { items: addresses } = useAddresses();
  const [addingAddress, setAddingAddress] = useState(false);
  const [selectedId, saveId] = useProfileValue("delivery-address-id", "");
  const address = addresses.find(entry => entry.id === selectedId) ?? addresses[0];
  const addressForm = useForm({
    defaultValues: { id: "" },
    resolver: zodResolver(z.object({ id: z.string().refine(id => addresses.some(entry => entry.id === id), t("selectAddress")) })),
  });
  const [cards] = useProfileValue("cards",defaultCards);
  const [method, selectMethod] = useState("");
  const methods = [...cards.map(n => "•••• "+n), ...wallets];
  const paymentMethod = methods.includes(method) ? method : methods[0];
  const [code, setCode] = useState("");
  const offerForm = useForm({
    defaultValues: { code: "" },
    resolver: zodResolver(z.object({ code: z.string().trim().max(80).refine(value => !value || value === offerCode, t("invalid")) })),
  });
  const [orders, saveOrders] = useProfileValue<StoredOrder[]>("orders", []);
  const sheet = useRef<HTMLDialogElement>(null);
  const count = entries.reduce((sum, item) => sum + basket[item.id]!, 0) + configured.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = entries.reduce(
    (sum, item) => sum + basket[item.id]! * ((catalogById.get(item.id)?.price ?? item.price * 100) / 100),
    0,
  ) + configured.reduce((sum, line) => sum + displayUnitPrice(line) * line.quantity / 100, 0);

  function displayUnitPrice(line: (typeof configured)[number]) {
    const item = catalogById.get(line.id);
    return item?.available && !blockedLines.includes(line) ? catalogUnitPrice(item, line.size, line.toppings) : line.unitPrice;
  }

  const [scheduledAt, setScheduledAt] = useProfileValue("checkout-scheduled-at", "");
  const discount = code ? Math.min(offerAmount, subtotal) : 0;
  const total = subtotal - discount;

  const { reset: resetOffer } = offerForm;
  useEffect(() => {
    if (!stored || !count) return;
    if (!history.state?.yespizOfferPicker && !new URLSearchParams(location.search).has("offerSheet")) return;
    const draft = sessionStorage.getItem(checkoutOfferDraft);
    if (draft === null) return;
    const applied = sessionStorage.getItem(checkoutOfferDraft + "-applied");
    setCode(applied && (applied === offerCode) ? applied : "");
    resetOffer({code:draft});
    setScreen("payment");
  }, [stored, count, resetOffer, online]);

  useEffect(() => {
    if (screen !== "payment" || !sheet.current || sessionStorage.getItem(checkoutOfferDraft) === null) return;
    sheet.current.showModal();
    sessionStorage.removeItem(checkoutOfferDraft);
    sessionStorage.removeItem(checkoutOfferDraft + "-applied");
    const url = new URL(location.href);
    url.searchParams.delete("offerSheet");
    history.replaceState({...history.state, yespizOfferPicker:false}, "", url);
  }, [screen, stored]);

  function show(next: Screen, backward = false) {
    startTransition(() => {
      addTransitionType(backward ? "nav-back" : "slide");
      setScreen(next);
    });
    window.scrollTo(0, 0);
  }
  function back() {
    if (screen === "done" && !receipt?.approved) {
      const url = new URL(window.location.href);
      url.searchParams.delete("payment");
      window.history.replaceState(window.history.state, "", url);
      show("payment", true);
    } else if (screen === "address") show("delivery", true);
    else if (screen === "payment") show("delivery", true);
    else if (screen === "delivery") show("items", true);
    else if (screen === "done") router.replace("/orders");
    else {
      const previous = previousAppPath();
      if (previous && (["/", "/orders", "/menu"].includes(previous) || menu.some(item => previous === "/menu/" + item.id))) router.back();
      else router.replace("/menu");
    }
  }
  const [shops, setShops] = useState<{ owner: string; name: string; accepting: boolean; paymentsAvailable: boolean; demoPayment?: boolean }[]>([]);
  const [shopsStatus, setShopsStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [shopsAttempt, setShopsAttempt] = useState(0);
  const owner = shops[0]?.owner;
  const [slots, setSlots] = useState<string[]>([]);
  const [slotStatus, setSlotStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0);
  const [deliveryCheck, setDeliveryCheck] = useState<{
    key: string;
    result: { minimum: number; fee: number; etaMinutes: number } | { error: string };
  } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [confirmedQuote, setConfirmedQuote] = useState<{ key: string; price: CheckoutQuote } | null>(null);
  const requestRef = useRef({ key: "", reference: "" });
  const [resume, setResume] = useState("");
  const [returnedWithoutPayment, setReturnedWithoutPayment] = useState(false);
  const orderInput = { owner, address, scheduledAt, code, items: [
    ...entries.map(item => ({ id: item.id, quantity: basket[item.id] })),
    ...configured.map(({ id, quantity, size, toppings, removed }) => ({ id, quantity, size, toppings, removed })),
  ] };
  const basketOverLimit = false;
  const quoteKey = JSON.stringify(orderInput);
  const currentQuote = confirmedQuote?.key === quoteKey ? confirmedQuote.price : null;
  
  
  
  async function advance() {
    if (pending) return;
    
    if (screen === "items") { show("delivery"); return; }
    if (screen === "delivery" && address) show("payment");
    if (screen === "payment" && address) {
      if (scheduledAt && Date.parse(scheduledAt) <= Date.now()) { show("delivery"); return; }
      // The demo can exercise a declined payment without consuming the basket.
      let approved =
        new URLSearchParams(window.location.search).get("payment") !==
        "declined";
      const reference = requestRef.current.reference ||= "FIT" + crypto.randomUUID();
      if (approved) {
        try {
          saveOrders([{ point: address.point, paymentMethod, scheduledAt: scheduledAt || undefined, reference, date: new Date().toISOString(), total, address: addressLine(address), items: { ...basket } }, ...orders]);
          setScheduledAt("");
          localStorage.removeItem("yespiz-basket");
          window.dispatchEvent(new Event("storage"));
        } catch {
          approved = false;
        }
      }
      setPending(false);
      playUiSound(approved ? "confirmed" : "select");
      setReceipt({
        approved,
        reference,
        date: new Date(),
        subtotal,
        discount,
        total,
      });
      show("done");
    }
  }
  return (
    <PageTransition pageKey={screen} effect="slide">
      <main className="checkout">
        <header aria-busy={pending}>
          <Button
            isIconOnly size="lg"
            variant="secondary"
            aria-label={t("back")}
            onPress={back}
          >
            <AppIcon name="chevron-left" />
          </Button>
          <h1 ref={stepHeading} tabIndex={-1}>
            {screen === "done"
              ? t("details")
              : screen === "address"
                ? t("selectAddress")
                : screen === "delivery"
                  ? (german ? "Lieferung" : "Delivery")
                  : screen === "payment"
                    ? t("payment")
                    : t("title")}
          </h1>
        </header>
        {screen === "done" && receipt ? (
          <Card
            className="payment-receipt"
            data-result={receipt.approved ? "success" : "failure"}
          >
            <Card.Header className="receipt-heading">
              <div className="receipt-scene" aria-hidden="true">
                <span className="receipt-window" />
                <span className="receipt-table" />
                <span className="receipt-seal">
                  {receipt.approved ? <Check /> : <X />}
                </span>
              </div>
              <h2 role="status">
                {t(receipt.approved ? "registered" : "failed")}
              </h2>
            </Card.Header>
            <Card.Content className="receipt-content">
              <dl>
                {(
                  [
                    [QrCode, t("trackingCode"), receipt.reference],
                    [
                      CalendarDays,
                      t("paymentDate"),
                      format.dateTime(receipt.date, {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                      }),
                    ],
                    [ShoppingBag, t("amount"), money(receipt.subtotal)],
                    [BadgePercent, t("discount"), money(receipt.discount)],
                    [ShoppingBasket, t("total"), money(receipt.total)],
                  ] as const
                ).map(([Icon, label, value]) => (
                  <div key={label}>
                    <dt>
                      <Icon aria-hidden="true" />
                      {label}
                    </dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </Card.Content>
            <Button onPress={receipt.approved ? () => router.replace("/orders") : back}>{t(receipt.approved ? "viewOrders" : "back")}</Button>
          </Card>
        ) : !count ? (
          <div className="list-empty" aria-live="polite">{stored && <img src="/empty/basket.webp" alt="" />}
            {stored && dish("empty")}{" "}
            {stored && <ButtonLink href="/menu">{t("menu")}</ButtonLink>}
          </div>
        ) : (
          <>
            {(screen === "items" || screen === "delivery") && (
              <Card className="checkout-summary">
                <h2>
                  <PackageOpen />
                  {t("summary")}
                  <b>
                    <span aria-hidden="true"><SlidingNumber number={count} /></span>
                    <span className="sr-only">{format.number(count)}</span>
                  </b>
                </h2>
                <dl>
                  {[
                    [t("amount"), subtotal],
                    ...(discount ? [[t("discount"), discount]] : []),
                    [t("total"), total],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {money(
                          Number(value),
                          label === t("total")
                            ? subtotal
                            : Number(value),
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            )}
            {screen === "items" && basketOverLimit && <p role="alert">{german ? `Maximal ${maxBasketLines} Positionen und ${maxLineQuantity} Stück pro Position. Passe deinen Warenkorb an.` : `Adjust your basket to at most ${maxBasketLines} lines and ${maxLineQuantity} items per line.`}</p>}
            
            {screen === "items" &&
              entries.map((item) => {
                const liveItem = catalogById.get(item.id);
                const name = liveItem?.name ?? dish(item.key);
                return <MenuCard key={item.id} item={liveItem ? { ...item, image: catalogImage(liveItem) ?? item.image, price: liveItem.price / 100 } : item} liveName={name} basket={{ quantity:basket[item.id]!, details: undefined, controls:(
                  <RollingCounter max={undefined} start={basket[item.id]} value={basket[item.id]} label={dish("quantity")+" · "+name} lessLabel={dish("decrease")} moreLabel={dish("increase")} onChange={quantity => {
                    const next = readBasket();
                    if (quantity) next[item.id] = quantity;
                    else delete next[item.id];
                    localStorage.setItem("yespiz-basket", JSON.stringify(next));
                    window.dispatchEvent(new Event("storage"));
                  }} />
                )}} />;
              })}
            {screen === "items" && configured.map(line => {
              const item = catalogById.get(line.id);
              const name = item?.name ?? line.name;
              const image = item && catalogImage(item);
              const options = [line.size, ...line.toppings.map(id => `+${item?.addOns.find(option => option.id === id)?.name ?? id}`),
                ...line.removed.map(ingredient => `−${ingredient}`)].filter(Boolean);
              return <Card key={line.key} className="checkout-card"><Card.Content>
              <div className="configured-basket-heading">
                {image && <Image src={image} width={72} height={72} alt="" />}
                <div className="basket-product-copy">
                  <ButtonLink href={`/menu/${encodeURIComponent(line.id)}`}>{name}</ButtonLink>
                  {options.length > 0 && <p>{options.join(" · ")}</p>}
                </div>
              </div>
              
              {item?.available && <Button size="sm" variant="secondary" aria-expanded={editingLine === line.key}
                onPress={() => setEditingLine(editingLine === line.key ? "" : line.key)}>
                {editingLine === line.key ? (german ? "Bearbeitung schließen" : "Close editor") : (german ? "Optionen bearbeiten" : "Edit options")}
              </Button>}
              {item?.available && editingLine === line.key && <DishOptions item={item} editing={line} standalone={false}
                connectionFailed={menuFailed} retry={retryMenu} onDone={() => setEditingLine("")}/>}
              <div className="basket-product-actions"><strong>{money(displayUnitPrice(line) / 100)}</strong>
              <RollingCounter max={undefined} start={line.quantity} value={line.quantity} label={`${dish("quantity")} · ${name}`} lessLabel={dish("decrease")} moreLabel={dish("increase")} onChange={quantity => {
                saveConfiguredBasket(readConfiguredBasket().flatMap(item => item.key !== line.key ? [item] : quantity ? [{ ...item, quantity }] : []));
              }} />
              </div>
            </Card.Content></Card>;
            })}
            {screen === "delivery" && (
              <Card className="checkout-card">
                <h2>
                  <MapPin />
                  {t("location")}
                  {address && <Button
                    variant="outline" size="sm"
                    onPress={() => {
                      addressForm.reset({ id: address?.id ?? "" });
                      show("address");
                    }}
                  >
                    {t("edit")} <Pencil />
                  </Button>}
                </h2>
                {address ? <div className="checkout-panel"><b>{address.name}</b><p>{addressLine(address)}</p></div> : (
                  <div className="checkout-address-empty">
                    <img className="empty-art" src="/empty/address.webp" alt="" /><strong>{settings("emptyAddress")}</strong>
                    <p>{settings("addressHint")}</p>
                    <Button variant="secondary" onPress={() => setAddingAddress(true)}><Plus />{settings("addAddress")}</Button>
                  </div>
                )}
              </Card>
            )}
            
            {screen === "delivery" && <ScheduleOrder value={scheduledAt} onChange={setScheduledAt} />}
            {screen === "address" && (
              <form
                id="checkout-address"
                className="checkout-form"
                onSubmit={addressForm.handleSubmit(({ id }) => { saveId(id); show("delivery"); })}
              >
                <Controller control={addressForm.control} name="id" render={({ field }) => (
                  <div className="saved-address-list settings-list" role="group" aria-label={t("selectAddress")}>
                    {addresses.map(entry => <SavedAddressRow key={entry.id} item={entry}
                      selected={field.value === entry.id} onPress={() => field.onChange(entry.id)} />)}
                  </div>
                )} />
                <Button type="button" variant="secondary" onPress={() => setAddingAddress(true)}>{settings("addAddress")}</Button>
                {addressForm.formState.errors.id && <p role="alert">{addressForm.formState.errors.id.message}</p>}
              </form>
            )}
            {screen === "payment" && (
              <>
                
                <Card className="checkout-card">
                  <h2>
                    <BadgePercent />
                    {t("offers")}
                    {code && (
                      <span className="checkout-offer-code">
                        {code}
                        <Check aria-hidden="true" />
                      </span>
                    )}
                    <Button
                      size="sm"
                      onPress={() => {
                        offerForm.reset({ code });
                        sheet.current?.showModal();
                      }}
                    >
                      {t(code ? "edit" : "add")}
                      {code ? <Pencil /> : <Plus />}
                    </Button>
                  </h2>
                </Card>
                <Card className="checkout-card">
                  <h2>
                    <CreditCard />
                    {t("payment")}
                  </h2>
                  {<fieldset aria-label={t("payment")} className="grid gap-2">{methods.map(name =>
                    <label className="checkout-choice cursor-pointer" key={name}>
                      <input type="radio" name="paymentMethod" checked={paymentMethod === name} onChange={() => selectMethod(name)}/>{name}
                    </label>)}</fieldset>}
                </Card>
                <dialog
                  ref={sheet}
                  aria-labelledby="offer-heading"
                  className="offer-sheet"
                >
                  <form
                    onSubmit={offerForm.handleSubmit(values => { setCode(values.code); sheet.current?.close(); })}
                  >
                    <header>
                      <Button
                        isIconOnly
                        size="lg"
                        aria-label={t("close")}
                        onPress={() => sheet.current?.close()}
                      >
                        <X />
                      </Button>
                      <h2 id="offer-heading">{t("offers")}</h2>
                    </header>
                    <label>
                      {t("code")}
                      <Input
                        autoFocus
                        {...offerForm.register("code")}
                        aria-invalid={!!offerForm.formState.errors.code}
                        aria-describedby={offerForm.formState.errors.code ? "code-error" : undefined}
                        placeholder={t("code")}
                      />
                    </label>
                    {offerForm.formState.errors.code && <p id="code-error" role="alert">{offerForm.formState.errors.code.message}</p>}
                    <ButtonLink href="/profile/offers?from=checkout" transitionTypes={["slide"]} onNavigate={() => {
                      history.replaceState({...history.state, yespizOfferPicker:true}, "");
                      sessionStorage.setItem(checkoutOfferDraft, offerForm.getValues("code"));
                      sessionStorage.setItem(checkoutOfferDraft + "-applied", code);
                      sheet.current?.close();
                    }}>{t("browseOffers")}</ButtonLink>
                    <footer>
                      <Button
                        variant="outline"
                        onPress={() => sheet.current?.close()}
                      >
                        {t("continue")}
                      </Button>
                      <Button type="submit">{t("save")}</Button>
                    </footer>
                  </form>
                </dialog>
              </>
            )}
            {addingAddress && <Card className="checkout-card"><Card.Content>
              <h2>{settings("addAddress")}</h2>
              <AddressForm inSheet initial={{id:"",name:"",line:""}} onSave={() => {
                void Promise.resolve();
              }} />
              <Button type="button" variant="secondary" onPress={() => setAddingAddress(false)}>{t("back")}</Button>
            </Card.Content></Card>}
            <footer className="checkout-bottom">
              {screen === "address" ? (
                <Button isDisabled={!addresses.length} type="submit" form="checkout-address">
                  {t("confirmAddress")}
                </Button>
              ) : (
                <>
                  <div>
                    <small>{dish("total")}</small>
                    <strong>{money(currentQuote ? currentQuote.total / 100 : total, subtotal)}</strong>
                  </div>
                  <Button isDisabled={pending || ((hasUnavailableItems || basketOverLimit) ? screen === "items" : screen === "delivery" && (!address))} data-own-sound={screen === "payment" ? "" : undefined} onPress={advance}>
                    {(hasUnavailableItems || basketOverLimit) && screen !== "items" ? (german ? "Warenkorb prüfen" : "Review basket") :
                      t(screen === "payment" ? "confirmDemo" : "continue")}
                  </Button>
                </>
              )}
            </footer>
          </>
        )}
      </main>
    </PageTransition>
  );
}

