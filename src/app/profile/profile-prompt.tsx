"use client";

import { Button } from "@heroui/react";
import { ArrowRight, Camera, Sparkle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { initialAccount, useProfileValue } from "./profile-data";
import "./profile-prompt.css";

export function ProfilePrompt() {
  const [due, consume] = useProfileValue("profile-prompt-at", 0);
  const [account, , ready] = useProfileValue("account", initialAccount);
  const [visible, setVisible] = useState(false);
  const edit = useRef(false);
  const router = useRouter();
  const german = useLocale().startsWith("de");
  const checkout = useTranslations("Application.checkout");

  useEffect(() => {
    if (!ready || !due || visible) return;
    function present() {
      if (document.hidden || document.querySelector(
        'dialog[open], [role="dialog"]:not([inert]), .basket-confirmation, .profile-drawer-backdrop'
      )) {
        timer = window.setTimeout(present, 1000);
        return;
      }
      setVisible(true);
    }
    let timer = window.setTimeout(present, Math.max(600, due - Date.now()));
    return () => window.clearTimeout(timer);
  }, [due, ready, visible]);

  if (!visible) return null;
  const firstName = account.name.trim().split(/\s+/)[0];
  return <BottomSheet fitContent title={german ? "Dein Profil" : "Your profile"} closeLabel={checkout("close")}
    onClose={() => {
      setVisible(false);
      consume(0);
      if (edit.current) router.push("/profile/account/");
    }}>
    {close => <div className="profile-prompt">
      <div className="profile-prompt-art" aria-hidden>
        <span>{Array.from(firstName)[0]}</span>
        <Image src="/menu/products/salamiPizza-angled.webp" alt="" width={78} height={78} />
        <Camera size={43} />
        <Sparkle size={21} />
        <Sparkle size={13} />
      </div>
      <h2>{german ? "Willkommen" : "Welcome"}, <bdi>{firstName}</bdi>!</h2>
      <p>{german ? "Füge ein Foto, dein Geburtsdatum und dein Geschlecht hinzu. Alle Angaben sind freiwillig."
        : "Make it yours with a photo, birthday and gender. All three are optional."}</p>
      <Button fullWidth onPress={() => { edit.current = true; close(); }}>
        {german ? "Profil vervollständigen" : "Complete profile"} <ArrowRight size={19} />
      </Button>
      <Button fullWidth variant="ghost" onPress={close}>{german ? "Vielleicht später" : "Maybe later"}</Button>
    </div>}
  </BottomSheet>;
}
