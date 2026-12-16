"use client";

import { Button } from "@heroui/react";
import { CircleCheck, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { demoCode, resetVerifiedPassword, verifyRecoveryCode } from "../auth/actions";
import { OneTimeCode } from "../auth/OneTimeCode";
import { PasswordStep } from "../auth/password-step";
import { BackLink } from "../components/back-link";
import { initialAccount, useProfileValue } from "./profile-data";
import { holdCodePhase } from "@/components/ui/split-field";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";

export function Security() {
  const t = useTranslations("Application.profile");
  const settings = useTranslations("Application.settings");
  const german = useLocale().startsWith("de");
  const [account, , ready] = useProfileValue("account", initialAccount);
  const [pending] = useProfileValue("password-pending", "");
  const action = pending === account.email.trim().toLowerCase()
    ? (german ? "Passwort festlegen" : "Set a password") : t("changePassword");
  const [step, setStep] = useState<"verify" | "password" | "done">("verify");
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"type" | "check" | "ok" | "no">("type");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const Glyph = step === "verify" ? ShieldCheck : CircleCheck;
  if (!ready) return <LoadingSkeleton layout="security" />;

  async function verify(value: string) {
    if (!ready || phase !== "type" || value.length !== demoCode.length) return;
    setError("");
    setPhase("check");
    await holdCodePhase("check");
    const result = await verifyRecoveryCode(account.email, value);
    if (result.error) {
      setPhase("no");
      setError(t("wrongCode"));
      await new Promise(resolve => setTimeout(resolve, 750));
      setCode("");
      setPhase("type");
      return;
    }
    setPhase("ok");
    await holdCodePhase("ok");
    setStep("password");
  }

  async function finish(password: string) {
    setSaving(true);
    setError("");
    try {
      const result = await resetVerifiedPassword(password, account.email);
      if (result.error) setError(settings("saveError"));
      else setStep("done");
    } catch {
      setError(settings("saveError"));
    } finally {
      setSaving(false);
    }
  }

  return <section className="security-flow" key={step}>
    <div className="security-intro" aria-live="polite">
      {step === "password"
        ? <Image src="/profile/password-key.webp" alt="" width={86} height={86} unoptimized />
        : <span className="security-icon"><Glyph size={26} aria-hidden /></span>}
      <h2>{step === "done" ? t("passwordDone") : action}</h2>
      {step === "verify" ? <>
        <p>{t("verifyIdentity")}<strong>{account.email}</strong></p>
        <p>{t("demoVerification")}</p>
      </> : <p>{t(step === "password" ? "passwordDemo" : "demoDone")}</p>}
    </div>
    {step === "verify" && <form className="auth-form" onSubmit={event => {
      event.preventDefault();
      void verify(String(new FormData(event.currentTarget).get("otp") ?? ""));
    }}>
      <OneTimeCode code={code} phase={phase} disabled={!ready} german={german}
        onChange={value => { setError(""); setCode(value); }} onComplete={form => form.requestSubmit()} />
      {error && <p role="alert">{error}</p>}
      <Button type="button" className="security-fill" variant="secondary" isDisabled={!ready || phase !== "type"}
        onPress={() => { setCode(demoCode); void verify(demoCode); }}>
        {t("useDemoCode", { code: demoCode })}
      </Button>
    </form>}
    {step === "password" && <PasswordStep busy={saving} finish={finish}
      newLabel={t("newPassword")} submitLabel={action}>
      {error && <p role="alert">{error}</p>}
    </PasswordStep>}
    {step === "done" && <BackLink className="button button--primary" href="/profile/settings">{t("returnSettings")}</BackLink>}
  </section>;
}
