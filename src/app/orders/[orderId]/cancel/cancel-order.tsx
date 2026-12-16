"use client";

import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { shoppingStorage } from "@/lib/app-entry";
import { Button, TextArea } from "@heroui/react";
import { Check, Clock3, Copy, MapPin, MessageSquareText, PhoneOff, Pizza, ShoppingBag, Undo2 } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { orderNumber } from "../../order-href";
import { orderStatus, useOrder } from "../../use-order";
import "./cancel.css";

const reasons = [
  ["wait", Clock3], ["address", MapPin], ["items", ShoppingBag],
  ["duplicate", Copy], ["contact", PhoneOff], ["changed", Undo2], ["other", MessageSquareText],
] as const;

export function CancelOrderSheet({ orderId, onClose, onCancelled }: {
  orderId: string;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const t = useTranslations("Application");
  const format = useFormatter();
  const { order, ready, status } = useOrder(orderId);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const noteField = useRef<HTMLTextAreaElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const keep = useRef(false);
  const submitted = useRef(false);
  const eligible = ready && order && status === "active";
  const valid = reason !== "" && (reason !== "other" || note.trim() !== "");
  const unavailable = t(ready ? "cancellation.unavailable" : "orderList.loading");
  const closeLabel = t("checkout.close");

  useEffect(() => {
    if (reason !== "other") return;
    // The drawer's scroll padding also leaves room for Continue below the field.
    noteField.current?.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [reason]);

  function confirm() {
    if (!eligible || !valid || submitted.current) return;
    const key = "yespiz-cancelled-" + orderId;
    try {
      const storage = shoppingStorage();
      if (orderStatus(order, Date.now()) !== "active") {
        setError(t("cancellation.unavailable"));
        return;
      }
      storage.setItem(key + "-reason", JSON.stringify({ reason, note: reason === "other" ? note.trim() : "" }));
      storage.setItem(key + "-at", String(Date.now()));
      storage.setItem(key, "yes");
    } catch {
      setError(t("cancellation.failed"));
      return;
    }
    submitted.current = true;
    window.dispatchEvent(new Event("order-cancelled"));
    onCancelled();
  }

  return <BottomSheet fitContent className="cancel-sheet" title={t("cancellation.title")}
    closeLabel={closeLabel} onClose={onClose}>
    {close => <>
      {!eligible ? <p role="status">{unavailable}</p> : <>
        <fieldset className="cancel-reasons">
          <legend>{t("cancellation.prompt")}</legend>
          {reasons.map(([value, Icon]) => <label key={value}>
            <input type="radio" name="cancel-reason" value={value}
              checked={reason === value} onChange={() => setReason(value)} />
            <Icon size={18} aria-hidden="true" />
            {t(`cancellation.${value}`)}
            <span aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
          </label>)}
        </fieldset>
        {reason === "other" && <TextArea ref={noteField} aria-label={t("cancellation.other")} placeholder={t("cancellation.details")}
          value={note} rows={3} maxLength={1000} required onChange={event => setNote(event.target.value)} />}
        <Button fullWidth isDisabled={!valid} aria-haspopup="dialog" onPress={() => setConfirming(true)}>
          {t("checkout.continue")}
        </Button>
      </>}
      {confirming && <BottomSheet fitContent className="cancel-sheet" title={t("order.confirm")}
        closeLabel={closeLabel} onClose={() => {
          setConfirming(false);
          setError("");
          if (keep.current) close();
        }}>
        {closeConfirm => <>
          {eligible ? <>
            <div className="cancel-summary">
              <Pizza size={20} aria-hidden="true" />
              <strong>{t("home.activeOrder", { reference: orderNumber(orderId) })}</strong>
              <b>{format.number(order.total, { style: "currency", currency: "EUR", minimumFractionDigits: 0 })}</b>
            </div>
            <p>{t("cancellation.warning")}</p>
            {error && <p role="alert">{error}</p>}
            <Button fullWidth variant="danger" onPress={confirm}>{t("cancellation.title")}</Button>
          </> : <p role="status">{unavailable}</p>}
          <Button fullWidth onPress={() => {
            keep.current = true;
            closeConfirm();
          }}>{eligible ? t("order.keep") : closeLabel}</Button>
        </>}
      </BottomSheet>}
    </>}
  </BottomSheet>;
}
