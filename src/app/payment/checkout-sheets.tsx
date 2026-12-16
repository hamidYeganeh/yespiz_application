"use client";

import { DrinkImage } from "../menu/drink-image";
import { Button } from "@heroui/react";
import { Check, LockKeyhole, ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { PaymentMark } from "../profile/address-payment";
import { RollingCounter } from "../components/rolling-counter";
import { maxLineQuantity } from "@/lib/basket-limits";
import { addConfiguredLines, type ConfiguredLine } from "./cart";
import { useCatalog } from "@/shared/use-catalog";
import { drinkLine, drinkName } from "./sides";

export function SideSuggestions({ configured, onClose }: {
  configured: ConfiguredLine[]; onClose: () => void;
}) {
  const locale = useLocale();
  const de = locale.startsWith("de");
  const t = useTranslations("Application.checkout");
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const { drinks: sides } = useCatalog();
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const [error, setError] = useState(false);
  const selected = sides.filter(s => amounts[s.id] > 0);
  const cost = selected.reduce((total, side) => total + amounts[side.id] * side.price, 0);
  const [added, setAdded] = useState(false);

  function add(close: () => void) {
    if (added || !selected.length) return;
    try {
      const result = addConfiguredLines(selected.map(side => drinkLine(side, de, amounts[side.id])));
      if (result !== "saved") return setError(true);
      setAdded(true);
      close();
    } catch { setError(true); }
  }

  return <BottomSheet title={de ? "Noch etwas dazu?" : "Anything to go with it?"} fitContent closeLabel={t("close")} onClose={onClose}>
    {close => <div className="checkout-sides">
      <div className="checkout-drink-list" data-lenis-prevent>{sides.map(side => {
        const name = drinkName(side, de);
        const remaining = maxLineQuantity - (configured.find(item => item.id === side.id)?.quantity ?? 0);
        return <div key={side.id} className="checkout-side">
          <DrinkImage drink={side} />
          <div><strong>{name}</strong><small>{side.size && side.size + " · "}{money.format(side.price / 100)}</small></div>
          <RollingCounter start={0} value={amounts[side.id] ?? 0} max={Math.max(0, remaining)} label={name + " " + side.size}
            lessLabel={"− " + name + " " + side.size} moreLabel={"+ " + name + " " + side.size}
            onChange={quantity => { setError(false); setAmounts(current => ({ ...current, [side.id]: quantity })); }} />
        </div>;
      })}</div>
      {error && <p role="alert">{de ? "Bitte prüfe die Menge im Warenkorb." : "Check the quantities in your basket."}</p>}
      <Button fullWidth onPress={() => cost ? add(close) : close()} isDisabled={added}>
        {cost ? (de ? "Hinzufügen · " : "Add to order · ") + money.format(cost / 100)
          : de ? "Ohne Extras weiter" : "Continue without extras"} <ArrowRight size={18} />
      </Button>
      {cost > 0 && <Button fullWidth variant="ghost" onPress={close}>{de ? "Überspringen" : "Skip extras"}</Button>}
    </div>}
  </BottomSheet>;
}

export function PaymentReview({ method, amount, destination, onClose, onConfirm }: {
  method: string; amount: string; destination: string; onClose: () => void; onConfirm: (declined: boolean) => void;
}) {
  const de = useLocale().startsWith("de");
  const t = useTranslations("Application.checkout");
  const [decline, setDecline] = useState(false);
  const stripe = method === "Stripe" || method.startsWith("••••");
  const provider = stripe ? "Stripe" : method;
  return <BottomSheet fitContent title={de ? "Zahlung prüfen" : "Review payment"} closeLabel={t("close")} onClose={onClose}>
    {close => <div className="payment-review">
      <div className="review-provider"><PaymentMark value={provider} /><strong>{provider} · Demo</strong><LockKeyhole size={17} /></div>
      <strong className="review-amount">{amount}</strong>
      <p>{destination}</p>
      <div className="checkout-group" role="group" aria-label={de ? "Testzahlung" : "Test payment"}>
        {[false, true].map(reject => <button key={String(reject)} type="button" className="checkout-row"
          aria-pressed={decline === reject} onClick={() => setDecline(reject)}>
          <span className="checkout-symbol">{decline === reject && <Check size={18} />}</span>
          <span><strong>{reject ? (de ? "Ablehnung testen" : "Test a decline")
            : stripe ? (de ? "Testkarte " : "Test card ") + (method === "Stripe" ? "•••• 4242" : method) : method}</strong>
            <small>{reject ? (de ? "Warenkorb bleibt erhalten" : "Keeps your basket for retry") : t("demoPayment")}</small></span>
        </button>)}
      </div>
      <Button fullWidth onPress={() => onConfirm(decline)}>{de ? "Testzahlung" : "Pay in demo"} · {amount}</Button>
      <Button fullWidth variant="ghost" onPress={close}>{de ? "Zurück zur Kasse" : "Back to checkout"}</Button>
    </div>}
  </BottomSheet>;
}
