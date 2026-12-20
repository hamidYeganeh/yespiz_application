"use client";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

import { useEffect, useRef, useState } from "react";
import { SlidingNumber } from "@animate-ui/react/primitives/texts/sliding-number";
import { Button, Input } from "@heroui/react";
import { BackIcon } from "@/shared/icons/back-icon";
import { ArrowRight, BadgePercent, Check, ChevronRight, MapPin, Pencil, Plus, ShieldCheck, X } from "lucide-react";
import Image from "next/image";
import { ProductImage } from "../menu/product-image";
import Link from "next/link";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { BasketLine } from "./basket-line";
import { lineOptions } from "./line-options";
import { useBasketContents } from "./basket-bar";
import { offerCode, offerAmount, checkoutOfferDraft } from "./discount";
import type { StoredOrder } from "../orders/order-data";
import { orderHref, orderNumber } from "../orders/order-href";
import { ButtonLink } from "../components/button-link";
import { EmptyArt } from "../components/empty-art";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { playUiSound } from "../ui-sounds";
import { PageTransition } from "../components/page-transition";
import { useCatalog } from "@/shared/use-catalog";
import { useRecipes } from "@/shared/use-recipes";
import { quote } from "@/shared/recipe-rules";
import { pizzaTone } from "../menu/pizza-ingredients";
import { ScheduleOrder } from "../../components/ui/calendar-widget";
import { useProfileValue } from "../profile/profile-data";
import { useGuest } from "../components/guest-session";
import { previousAppPath } from "../components/back-link";
import { catalogImage, catalogUnitPrice, useLiveCatalogState } from "../menu/live-catalog";
import { DishOptions } from "../menu/[id]/customize";
import { maxBasketLines, maxLineQuantity } from "@/lib/basket-limits";
import { clearBasket, countBasketLines } from "./cart";
import { defaultCards, wallets, addressLine, AddressForm, SavedAddressRow, PaymentMark, type Address } from "../profile/address-payment";
import { useAddresses } from "../profile/use-addresses";
import { kitchenFor } from "../profile/delivery-area";
import { PaymentReview, SideSuggestions } from "./checkout-sheets";
import { sideImage } from "./sides";
import "../profile/settings.css";
import "./checkout.css";

type Panel = "basket" | "addresses" | "method" | "offer" | "sides" | "review";
type Receipt = {
  approved: boolean;
  reference: string;
  date: Date;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  destination: string;
  scheduledAt: string;
};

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
  const home = useTranslations("Application.home");
  const locale = useLocale();
  const german = locale.startsWith("de");
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const money = (value: number, reserve = value) => (
    <PaymentAmount value={value} reserve={reserve} currency={currency} />
  );
  const router = useRouter();
  const { ready, basket, configured, count, lines } = useBasketContents();
  const { menu, drinks } = useCatalog();
  const { recipes, status: recipeStatus } = useRecipes();
  const entries = menu.filter(item => basket[item.id]);
  const { items: liveMenu, failed: menuFailed, retry: retryMenu } = useLiveCatalogState();
  const [editingLine, setEditingLine] = useState("");
  const catalogById = new Map(liveMenu?.map(item => [item.id, item]));
  const blockedItems = liveMenu ? entries.filter(item => !catalogById.get(item.id)?.available) : [];
  const blockedLines = liveMenu ? configured.filter(line => {
    const item = catalogById.get(line.id);
    return !item?.available || (line.size && !item.sizes.some(option => option.id === line.size)) ||
      line.toppings.some(id => !item.addOns.some(option => option.id === id)) ||
      line.removed.some(ingredient => !item.removable.includes(ingredient));
  }) : [];
  const invalidRecipe = configured.some(line => line.changes && quote(recipes[line.id] ?? [], line.changes) === null);
  const hasUnavailableItems = invalidRecipe || blockedItems.length > 0 || blockedLines.length > 0 ||
    (!liveMenu && configured.some(line => !menu.some(item => item.id === line.id) && !drinks.some(item => item.id === line.id)));
  const [panel, setPanel] = useState<Panel | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const settings = useTranslations("Application.settings");
  const { items: addresses, save: saveAddress, ready: addressesReady } = useAddresses();
  const [draftAddress, setDraftAddress] = useState<Address | null>(null);
  const [addressError, setAddressError] = useState(false);
  const [selectedId, saveId] = useProfileValue("delivery-address-id", "");
  const address = addresses.find(entry => entry.id === selectedId) ?? addresses[0];
  const kitchen = kitchenFor(address?.point);
  const guest = useGuest();
  const [cards, , cardsReady] = useProfileValue<string[]>("cards", guest ? [] : defaultCards);
  const [method, selectMethod] = useProfileValue("checkout-method", "");
  const methods = [...cards.map(n => "•••• " + n), ...wallets];
  const paymentMethod = methods.includes(method) ? method : "Stripe";
  const [appliedCode, setCode] = useProfileValue("checkout-code", "");
  const code = appliedCode === offerCode ? offerCode : "";
  const [draftCode, setDraftCode] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [, saveOrders] = useProfileValue<StoredOrder[]>("orders", []);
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

  const [expiredSchedule, setExpiredSchedule] = useState(false);
  const confirming = useRef(false);
  const basketOverLimit = countBasketLines(basket, configured) > maxBasketLines ||
    entries.some(item => basket[item.id] > maxLineQuantity) ||
    configured.some(line => line.quantity > maxLineQuantity);
  const needsBasketReview = hasUnavailableItems || basketOverLimit;

  const featured = lines[0]?.item;
  const featuredDrink = drinks.find(drink => drink.id === lines[0]?.custom?.id);
  const ingredients = featured?.ingredients.filter(key => !lines[0].custom?.removed.includes(key)) ?? [];
  const tone = pizzaTone(ingredients);
  const basketWarnings = <>
    {basketOverLimit && <p role="alert">{t("basketLimit", {lines:maxBasketLines, quantity:maxLineQuantity})}</p>}
    {hasUnavailableItems && <p role="alert">{t("unavailableItems")}</p>}
  </>;
  const editingOptions = Boolean(editingLine && configured.some(entry => entry.key === editingLine));
  const closePanel = () => {
    setEditingLine("");
    setPanel(null);
  };

  useEffect(() => {
    if (!ready || !count) return;
    const url = new URL(location.href);
    if (url.searchParams.get("extras") !== "1") return;
    const frame = requestAnimationFrame(() => {
      url.searchParams.delete("extras");
      window.history.replaceState(history.state, "", url);
      if (!configured.some(line => sideImage(line.id)) && countBasketLines(basket, configured) < maxBasketLines) {
        setPanel("sides");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, count, basket, configured]);

  useEffect(() => {
    if (!ready || !count || (!history.state?.yespizOfferPicker && !new URLSearchParams(location.search).has("offerSheet"))) return;
    const draft = sessionStorage.getItem(checkoutOfferDraft);
    if (draft === null) return;
    const frame = requestAnimationFrame(() => {
      setDraftCode(draft);
      setPanel("offer");
      sessionStorage.removeItem(checkoutOfferDraft);
      const url = new URL(location.href);
      url.searchParams.delete("offerSheet");
      history.replaceState({...history.state, yespizOfferPicker:false}, "", url);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, count]);

  useEffect(() => {
    if (receipt) {
      window.scrollTo({top: 0, behavior: "instant"});
      heading.current?.focus({preventScroll: true});
    }
  }, [receipt]);

  function back() {
    if (receipt?.approved) router.replace("/orders/");
    else if (receipt) {
      confirming.current = false;
      const url = new URL(location.href);
      url.searchParams.delete("payment");
      history.replaceState(history.state, "", url);
      setReceipt(null);
    } else {
      const previous = previousAppPath();
      if (previous && (["/", "/orders", "/menu"].includes(previous) || menu.some(item => previous === "/menu/" + item.id))) router.back();
      else router.replace("/menu/");
    }
  }

  function editAddress(entry?: Address) {
    setAddressError(false);
    setDraftAddress(entry ?? {id: "", name: "", line: ""});
  }

  function confirmOrder(declined: boolean) {
    const now = Date.now();
    if (confirming.current || !count || needsBasketReview || !paymentMethod || editingOptions) return;
    if (!address || !kitchen) return editAddress(address);
    closePanel();
    if (scheduledAt && !(Date.parse(scheduledAt) > now)) {
      setExpiredSchedule(true);
      return;
    }
    confirming.current = true;
    // A declined demo payment leaves the basket available for another attempt.
    let approved = !declined && new URLSearchParams(location.search).get("payment") !== "declined";
    const reference = "FIT" + crypto.randomUUID();
    const date = new Date(now);
    if (approved) {
      try {
        saveOrders(current => [{
          point: address.point, kitchenId: kitchen.id, paymentMethod, scheduledAt: scheduledAt || undefined,
          reference, date: date.toISOString(), total, address: addressLine(address),
          items: Object.fromEntries(entries.map(item => [item.id, basket[item.id]])),
          configuredItems: configured.map(line => ({ ...line, unitPrice: displayUnitPrice(line) })),
        }, ...current]);
      } catch {
        approved = false;
      }
      if (approved) {
        clearBasket();
        setScheduledAt("");
        selectMethod("");
        setCode("");
      }
    }
    playUiSound(approved ? "confirmed" : "select");
    setReceipt({approved, reference, date, subtotal, discount, total, paymentMethod, scheduledAt, destination: addressLine(address)});
  }

  const addressEditor = draftAddress && <BottomSheet fitContent className="address-drawer"
    title={draftAddress.id ? t("editAddress") : settings("addAddress")} closeLabel={t("close")}
    onClose={() => setDraftAddress(null)}>
    {close => <AddressForm initial={draftAddress} error={addressError ? t("addressSaveError") : undefined}
      onSave={async entry => {
        try {
          const id = entry.id || crypto.randomUUID();
          await saveAddress({...entry, id});
          saveId(id);
          close();
        } catch { setAddressError(true); }
      }} />}
  </BottomSheet>;

  const addressButton = <button type="button" className="checkout-row" aria-haspopup="dialog"
    onClick={() => address ? setPanel("addresses") : editAddress()}>
    <span className="checkout-symbol"><MapPin size={20} /></span>
    <span><small>{t("deliveryAddress")}</small>
      <strong>{address ? addressLine(address) : settings("addAddress")}</strong>
      {kitchen && <small>{german ? "Demo-Filiale" : "Demo kitchen"} · {kitchen.name}</small>}
      {address?.deliveryNotes && <small>{address.deliveryNotes}</small>}
    </span>
    {address ? <ChevronRight size={18}/> : <Plus size={18}/>}
  </button>;

  return <PageTransition pageKey={receipt ? "result" : "checkout"} effect="slide">
    <main className="checkout checkout-flow">
      <header>
        <Button isIconOnly variant="secondary" aria-label={t("back")} onPress={back}><BackIcon /></Button>
        <AnimatedTitle ref={heading} tabIndex={-1}>{receipt ? t("details") : t("checkoutTitle")}</AnimatedTitle>
      </header>
      {receipt ? <section className="order-result" data-success={receipt.approved}>
        <div className="result-symbol">{receipt.approved ? <Check /> : <X />}</div>
        <h2 role="status">{t(receipt.approved ? "successTitle" : "failureTitle")}</h2>
        <p>{receipt.approved ? receipt.destination : t("retryHint")}</p>
        <dl className="checkout-group result-facts">
          {receipt.approved && <>
            <div><dt>{t("orderNumber")}</dt><dd>#{orderNumber(receipt.reference)}</dd></div>
            <div><dt>{t("paymentDate")}</dt><dd>{receipt.date.toLocaleString(locale, {dateStyle:"medium", timeStyle:"short"})}</dd></div>
            <div><dt>{t("deliveryTime")}</dt><dd>{receipt.scheduledAt ? new Date(receipt.scheduledAt).toLocaleString(locale, {dateStyle:"medium", timeStyle:"short"}) : t("asSoonAsPossible")}</dd></div>
          </>}
          <div><dt>{t("payment")}</dt><dd>{receipt.paymentMethod}</dd></div>
          {receipt.discount > 0 && <>
            <div><dt>{t("subtotal")}</dt><dd>{money(receipt.subtotal)}</dd></div>
            <div><dt>{t("discount")}</dt><dd>−{money(receipt.discount)}</dd></div>
          </>}
          <div><dt>{dish("total")}</dt><dd>{money(receipt.total)}</dd></div>
        </dl>
        <p>{t("demoPayment")}</p>
        <Button fullWidth onPress={receipt.approved ? () => router.replace(orderHref(receipt.reference)) : back}>
          {receipt.approved ? home("trackOrder") : t("retryPayment")} <ArrowRight size={18}/>
        </Button>
        {receipt.approved && <Button variant="ghost" fullWidth onPress={back}>{t("viewOrders")}</Button>}
      </section> : !ready || (count > 0 && (!addressesReady || !cardsReady)) ? (
        <LoadingSkeleton layout="checkout" />
      ) : !count ? (
        <div className="list-empty" aria-live="polite">
          <EmptyArt name="basket" />{dish("empty")}<ButtonLink href="/menu/">{t("menu")}</ButtonLink>
        </div>
      ) : <>
        <section className="checkout-section">
          <button type="button" className="checkout-summary" data-pizza-tone={tone} data-pizza-id={featured?.id}
            aria-haspopup="dialog" onClick={() => setPanel("basket")}>
            <span className="checkout-art" aria-hidden="true">
              <ProductImage src={featured?.image ?? featuredDrink?.angledPhoto ?? sideImage(lines[0]?.custom?.id) ?? "/orders/pizza.webp"} alt="" width={400} height={400} loading="eager" />
              {featured && (tone === "pepperoni" || ingredients.includes("freshBasil")) && <Image src={tone === "pepperoni" ? "/menu/ingredients/pepperoni-cinematic.webp" : "/menu/ingredients/freshBasil.webp"}
                alt="" width={96} height={96} />}
            </span>
            <strong>{t("yourOrder")}</strong>
            <span className="checkout-summary-count">{dish("basketItems", {count})} · {currency.format(subtotal)}</span>
            <span className="checkout-edit"><Pencil size={14} />{t("editBasket")}</span>
          </button>
          <button type="button" className="checkout-add-side" aria-haspopup="dialog" onClick={() => setPanel("sides")}>
            <Plus size={16}/>{german ? "Getränk hinzufügen" : "Add a drink"}
          </button>
          {basketWarnings}
        </section>
        <section className="checkout-section">
          <h2>{t("deliveryHeading")}</h2>
          <div className="checkout-group">
            {addressButton}
            <ScheduleOrder value={scheduledAt} onChange={value => { setScheduledAt(value); setExpiredSchedule(false); }} />
          </div>
          {expiredSchedule && <p role="alert">{t("scheduleExpired")}</p>}
        </section>
        <section className="checkout-section">
          <h2>{t("paymentHeading")}</h2>
          <div className="checkout-group">
            <button type="button" className="checkout-row" aria-haspopup="dialog" onClick={() => setPanel("method")}>
              <span className="checkout-symbol"><PaymentMark value={paymentMethod}/></span>
              <span><small>{t("payment")}</small><strong>{paymentMethod}</strong></span>
              <ChevronRight size={18} />
            </button>
            <button type="button" className="checkout-row checkout-offer" aria-haspopup="dialog"
              onClick={() => {setDraftCode(code); setInvalid(false); setPanel("offer");}}>
              <span className="checkout-symbol"><BadgePercent size={20}/></span>
              <span><strong>{code ? t("discount") : t("code")}</strong>
                {code && <small>{code}</small>}
              </span>
              {code ? <Check className="checkout-applied" size={18}/> : <Plus size={18}/>}
            </button>
          </div>
        </section>
        <footer className="checkout-actions">
          {discount > 0 && <>
            <div className="checkout-cost checkout-subtotal"><span>{t("subtotal")}</span>{money(subtotal)}</div>
            <div className="checkout-cost checkout-saving"><span>{t("discount")}</span><span>−{money(discount)}</span></div>
          </>}
          <div className="checkout-total" aria-live="polite" aria-atomic="true">
            <strong>{dish("total")}</strong><b>{money(total, subtotal)}</b>
          </div>
          <Button fullWidth isDisabled={!addressesReady || !cardsReady || !paymentMethod || recipeStatus === "loading"}
            aria-haspopup="dialog" onPress={() => needsBasketReview ? setPanel("basket") :
              !address || !kitchen ? editAddress(address) : setPanel("review")}>
            {needsBasketReview ? t("reviewBasket") : !address ? settings("addAddress") :
              !kitchen ? (german ? "Lieferort markieren" : "Pin delivery address") :
              (german ? "Weiter zur Zahlung" : "Continue to payment")} <ArrowRight size={18} />
          </Button>
          <p><ShieldCheck size={14} />{t("demoPayment")}</p>
        </footer>
        {panel === "sides" && <SideSuggestions configured={configured} onClose={closePanel} />}
        {panel === "review" && address && <PaymentReview method={paymentMethod} amount={currency.format(total)}
          destination={addressLine(address)} onClose={closePanel} onConfirm={confirmOrder} />}
        {panel === "basket" && <BottomSheet title={t("yourOrder")} fitContent closeLabel={t("close")} onClose={closePanel}>
          {close => <>
            {basketWarnings}
            <ul className="checkout-group checkout-products">
              {lines.map(line => {
                const custom = line.custom;
                const item = catalogById.get(custom?.id ?? line.key);
                const price = custom ? displayUnitPrice(custom) / 100 : item ? item.price / 100 : line.price;
                const options = custom && item ? lineOptions(custom, dish, item.addOns) : undefined;
                return <BasketLine key={line.key} line={line} price={price} editable
                  name={item?.name} image={item && catalogImage(item)} options={options}>
                  {custom?.changes && quote(recipes[custom.id] ?? [], custom.changes) === null &&
                    <small role="alert">{dish("recipeChanged")}</small>}
                  {custom && item?.available && <>
                    <Button size="sm" variant="secondary" aria-expanded={editingLine === custom.key}
                      onPress={() => setEditingLine(editingLine === custom.key ? "" : custom.key)}>
                      {editingLine === custom.key ? t("close") : (german ? "Optionen bearbeiten" : "Edit options")}
                    </Button>
                    {editingLine === custom.key && <DishOptions item={item} editing={custom} standalone={false}
                      connectionFailed={menuFailed} retry={retryMenu} onDone={() => setEditingLine("")}/>}
                  </>}
                </BasketLine>;
              })}
              <li><Link href="/menu/" className="checkout-more"><Plus size={16}/>{t("addMore")}</Link></li>
            </ul>
            <div className="checkout-edit-actions">
              <div aria-live="polite">{t("subtotal")}<strong>{money(subtotal)}</strong></div>
              <Button fullWidth isDisabled={editingOptions} onPress={close}>{t("doneEditing")} <Check size={18} /></Button>
            </div>
          </>}
        </BottomSheet>}
        {panel === "addresses" ? <BottomSheet title={t("deliveryAddress")} fitContent closeLabel={t("close")} onClose={closePanel}>
          {close => <>
            <div className="settings-list saved-address-list">
              {addresses.map(entry => <SavedAddressRow key={entry.id} item={entry} selected={entry.id === address?.id}
                onPress={() => {saveId(entry.id); close();}} />)}
            </div>
            {address && <Button fullWidth variant="secondary" className="mt-4" onPress={() => editAddress(address)}>{t("editAddress")}</Button>}
            <Button fullWidth className="mt-3" onPress={() => editAddress()}><Plus size={18}/>{settings("addAddress")}</Button>
            {addressEditor}
          </>}
        </BottomSheet> : addressEditor}
        {panel === "method" && <BottomSheet fitContent title={t("payment")} closeLabel={t("close")} onClose={closePanel}>
          {close => <div className="checkout-group method-options">
            {methods.map(value => <button type="button" className="checkout-row" key={value} aria-pressed={paymentMethod === value}
              onClick={() => {selectMethod(value); close();}}>
              <span className="checkout-symbol"><PaymentMark value={value}/></span>
              <strong>{value}</strong>{paymentMethod === value && <Check size={18}/>}
            </button>)}
          </div>}
        </BottomSheet>}
        {panel === "offer" && <BottomSheet fitContent title={t("offers")} closeLabel={t("close")} onClose={closePanel}>
          {close => <form className="checkout-picker" onSubmit={event => {
            event.preventDefault();
            if (draftCode.trim() !== offerCode) { setInvalid(true); return; }
            setCode(offerCode);
            close();
          }}>
            <label>{t("code")}
              <Input value={draftCode} autoComplete="off" maxLength={80} aria-invalid={invalid}
                onChange={event => {setDraftCode(event.target.value); setInvalid(false);}} />
            </label>
            {invalid && <p role="alert">{t("invalid")}</p>}
            <ButtonLink href="/profile/offers?from=checkout" transitionTypes={["slide"]} onNavigate={() => {
              history.replaceState({...history.state, yespizOfferPicker:true}, "");
              sessionStorage.setItem(checkoutOfferDraft, draftCode);
            }}>{t("browseOffers")} <ChevronRight size={16}/></ButtonLink>
            <Button type="submit" fullWidth isDisabled={!draftCode.trim()}>{t("applyCode")}</Button>
            {code && <Button type="button" variant="ghost" fullWidth onPress={() => { setCode(""); close(); }}>{t("removeCode")}</Button>}
          </form>}
        </BottomSheet>}
      </>}
    </main>
  </PageTransition>;
}

