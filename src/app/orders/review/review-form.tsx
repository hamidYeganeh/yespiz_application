"use client";
import { shoppingStorage } from "@/lib/app-entry";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { Button, TextArea } from "@heroui/react";
import { Check, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { orderNumber } from "../order-href";
import { useOrder } from "../use-order";
import "./review.css";

type Review = { rating: number; text: string };

function savedReview(order: string): Review {
  try {
    const saved: Review | null = JSON.parse(shoppingStorage().getItem("yespiz-review-" + order) ?? "null");
    if (saved && saved.rating >= 1 && saved.rating <= 5 && typeof saved.text === "string") return saved;
    const legacy = JSON.parse(shoppingStorage().getItem("yespiz.profile.order-reviews") ?? "{}");
    return { rating: 0, text: typeof legacy[order] === "string" ? legacy[order] : "" };
  } catch { return { rating: 0, text: "" }; }
}

export function OrderReviewSheet({ reference, onClose }: { reference: string; onClose: () => void }) {
  const t = useTranslations("Application");
  const { order, ready, status } = useOrder(reference);
  const [initial] = useState(() => savedReview(reference));
  const [rating, rate] = useState(initial.rating);
  const [text, write] = useState(initial.text);
  const [saved, setSaved] = useState(false);
  const [error, fail] = useState(false);

  return <BottomSheet title={t(initial.rating ? "orderList.edit" : "orderList.review")}
    className="review-sheet" fitContent closeLabel={t("checkout.close")} onClose={onClose}>
    {close => !ready || !order || status !== "completed"
      ? <p role="status">{t(ready ? "orderList.reviewUnavailable" : "orderList.loading")}</p>
      : <form onSubmit={event => {
        event.preventDefault();
        if (!rating || saved) return;
        try {
          shoppingStorage().setItem("yespiz-review-" + reference, JSON.stringify({ rating, text: text.trim() }));
          fail(false);
          setSaved(true);
        } catch { fail(true); }
      }} onChange={() => { setSaved(false); fail(false); }}>
        <fieldset>
          <legend>{t("home.activeOrder", { reference: orderNumber(reference) })} · {t("orderList.rating")}</legend>
          <div className="review-stars">
            {[1, 2, 3, 4, 5].map(n => <label key={n} data-lit={n <= rating}>
              <input type="radio" name="rating" value={n} required checked={rating === n}
                onChange={() => rate(n)} aria-label={t("orderList.stars", { rating: n })} />
              <Star size={24} aria-hidden="true" />
            </label>)}
          </div>
        </fieldset>
        <TextArea rows={3} maxLength={2000} value={text} onChange={event => write(event.target.value)}
          aria-label={t("orderList.comment")} placeholder={t("orderList.comment")} />
        {error && <p role="alert">{t("orderList.reviewSaveError")}</p>}
        {saved && <p role="status"><Check size={18} />{t("orderList.reviewSaved")}</p>}
        {saved ? <Button key="close" type="button" fullWidth onPress={close}>{t("checkout.close")}</Button>
          : <Button key="save" fullWidth type="submit" isDisabled={!rating}>{t("orderList.save")}</Button>}
      </form>}
  </BottomSheet>;
}
