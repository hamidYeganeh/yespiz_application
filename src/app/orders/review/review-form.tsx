"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button, Card, TextArea } from "@heroui/react";
import { useLocale } from "next-intl";
import { orderHref } from "../order-href";

type Review = { rating: number; text: string; published: boolean };
export function OrderReviewForm() {
  const query = useSearchParams();
  const de = useLocale().startsWith("de");
  const order = query.get("order") ?? "";
  const [rating, rate] = useState(0);
  const [text, write] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, fail] = useState("");
  useEffect(() => {
    let current = true;
    setReady(false); setSaved(false); fail("");
    try {
      const review: Review | null = JSON.parse(localStorage.getItem("yespiz-review-" + order) ?? "null");
      rate(review?.rating ?? 0); write(review?.text ?? "");
    } catch { rate(0); write(""); }
    setReady(true);
    return () => { current = false; };
  }, [order]);
  return <main className="checkout order-receipt review-form"><header><Link href={orderHref(order)}>{de ? "Bestellung" : "Order details"}</Link></header>
    <Card className="checkout-card"><Card.Content><h1>{de ? "Bestellung bewerten" : "Review your order"}</h1>
      <small className="receipt-reference">{order}</small>
      {error && <p role="alert">{error}</p>}
      {!ready && !error && <p role="status">{de ? "Wird geladen …" : "Loading…"}</p>}
      {ready && <form onSubmit={async e => {
        e.preventDefault(); setBusy(true); fail(""); setSaved(false);
        try { localStorage.setItem("yespiz-review-" + order, JSON.stringify({ rating, text: text.trim() })); setSaved(true); }
        catch (e) { fail(e instanceof Error ? e.message : "Could not save review."); }
        finally { setBusy(false); }
      }} onChange={() => setSaved(false)}>
        <fieldset><legend>{de ? "Deine Bewertung" : "Your rating"}</legend><div className="review-stars">
          {[1,2,3,4,5].map(n => <label key={n} data-lit={n <= rating}><input type="radio" name="rating" required checked={rating === n} onChange={() => rate(n)} aria-label={n + (de ? " von 5" : " out of 5")}/><span aria-hidden="true">★</span></label>)}
        </div></fieldset>
        <label>{de ? "Dein Kommentar" : "Your review"}<TextArea rows={4} required maxLength={2000} value={text} onChange={e => write(e.target.value)}/></label>
        <Button type="submit" isDisabled={busy || !rating || !text.trim()}>{de ? "Bewertung speichern" : "Save review"}</Button>
        {saved && <p role="status">{de ? "Auf diesem Gerät gespeichert." : "Review saved on this device."}</p>}
      </form>}
    </Card.Content></Card></main>;
}
