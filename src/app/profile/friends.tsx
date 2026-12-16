"use client";

import { useEffect, useState } from "react";
import { Button, Input } from "@heroui/react";
import { Check, Copy, Phone, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { InviteQr } from "@/components/ui/invite-qr";
import "./friends.css";

const code = "YESPIZ-DEMO";
type Contact = { name?: string[]; tel?: string[] };
type Picker = { select: (fields: string[], options: { multiple: boolean }) => Promise<Contact[]> };

function PhoneInvite({ message, onClose }: { message: string; onClose: () => void }) {
  const t = useTranslations("Application.settings");
  const checkout = useTranslations("Application.checkout");
  const [phone, setPhone] = useState("");
  const [rows, setRows] = useState<Contact[]>([]);
  const [notice, setNotice] = useState("");
  const picker = (navigator as Navigator & { contacts?: Picker }).contacts;
  const number = phone.replace(/[\s()-]/g, "");
  const valid = /^\+?\d{6,15}$/.test(number);

  return <BottomSheet fitContent title={t("invitePhone")} closeLabel={checkout("close")} onClose={onClose}>
    <div className="settings-form">
      <label>{t("phoneNumber")}
        <Input type="tel" value={phone} autoComplete="off" onChange={event => setPhone(event.target.value)} />
      </label>
      {picker && <Button variant="secondary" fullWidth onPress={async () => {
        try {
          setRows(await picker.select(["name", "tel"], { multiple: true }));
          setNotice("");
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError")) setNotice(t("contactsUnavailable"));
        }
      }}>{t("chooseContacts")}</Button>}
      {notice && <p role="status">{notice}</p>}
      {rows.flatMap(row => (row.tel ?? []).map(tel =>
        <button type="button" className="settings-card" key={tel} onClick={() => setPhone(tel)} aria-pressed={phone === tel}>
          <span><strong>{row.name?.[0]}</strong><small>{tel}</small></span>
        </button>
      ))}
      <p className="text-sm text-muted">{message}</p>
      <footer className="settings-action">
        <a className="button button--primary" aria-disabled={!valid}
          href={valid ? `sms:${number}?body=${encodeURIComponent(message)}` : undefined}>{t("inviteSms")}</a>
      </footer>
    </div>
  </BottomSheet>;
}

export function Friends() {
  const t = useTranslations("Application.settings");
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [status, setStatus] = useState<"codeCopied" | "inviteCopied" | "copyManually" | null>(null);
  const message = t("inviteMessage", { code });

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(null), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy(share = false) {
    try {
      await navigator.clipboard.writeText(share ? message : code);
      setStatus(share ? "inviteCopied" : "codeCopied");
    } catch {
      setStatus("copyManually");
    }
  }

  async function shareInvite() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Yespiz", text: message });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copy(true);
  }

  return <div className="invite-friends">
    <h2>{t("inviteScan")}</h2>
    <p>{t("inviteHint")}</p>
    <InviteQr code={code} label={t("inviteQr", { code })} />
    <div className="invite-code">
      <strong>{code}</strong>
      <Button isIconOnly variant="ghost" aria-label={t("copy")} onPress={() => copy()}>
        {status === "codeCopied" ? <Check /> : <Copy />}
      </Button>
    </div>
    <div className="invite-status" role="status">{status && t(status)}</div>
    <div className="invite-actions">
      <Button fullWidth onPress={shareInvite}><Share2 />{t("inviteShare")}</Button>
      <Button fullWidth variant="secondary" aria-haspopup="dialog" aria-expanded={phoneOpen}
        onPress={() => setPhoneOpen(true)}><Phone />{t("invitePhone")}</Button>
    </div>
    {phoneOpen && <PhoneInvite message={message} onClose={() => setPhoneOpen(false)} />}
  </div>;
}
