"use client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { PhotoCrop } from "../../components/ui/photo-crop";
import { AccountPickers } from "./account-pickers";
import { Button, Input } from "@heroui/react";
import Image from "next/image";
import { Icon } from "@/shared/icons/icon";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { useRef, useState } from "react";
import { previousAppPath } from "../components/back-link";
import { initialAccount, useProfileValue } from "./profile-data";

const offline = true;
function useAccount() {
  return useProfileValue("account", initialAccount);
}

function AccountPhoto({ photo, name, small = false }: { photo?: string; name: string; small?: boolean }) {
  const className = small ? "account-photo small" : "account-photo";
  return photo
    ? <Image className={className} width={120} height={120} src={photo} alt="" />
    : <span aria-hidden className={`${className} account-initial`}>{Array.from(name.trim())[0]}</span>;
}

export function AccountSummary() {
  const [account, , ready] = useAccount();
  if (!ready) return <span aria-hidden className="account-photo small" />;
  return <>
    <AccountPhoto photo={account.photo} name={account.name} small />
    <div className="min-w-0 flex-1">
      <strong dir="auto">{account.name}</strong>
      <p className="break-all text-sm">{account.email}</p>
    </div>
  </>;
}

export function Account() {
  const t = useTranslations("Application.settings");
  const router = useRouter();
  const [saved, save, ready] = useAccount();
  const [draft, setDraft] = useState<typeof saved | null>(null);
  const [status, setStatus] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<File | null>(null);
  if (!ready) return <LoadingSkeleton layout="account" />;
  const account = draft ?? saved;
  function update(key: keyof typeof saved, value: string) {
    setDraft({ ...account, [key]: value });
    setStatus("");
  }
  const unchanged = !account.name.trim() || JSON.stringify(saved) === JSON.stringify(account);
  return <form className="settings-form" onSubmit={event => {
    event.preventDefault();
    if (unchanged) return;
    try {
      save({ ...account, name: account.name.trim() });
    } catch {
      setStatus(t("saveError"));
      return;
    }
    try { localStorage.removeItem("yespiz.profile.profile-prompt-at"); } catch { /* Optional reminder. */ }
    setDraft(null);
    if (previousAppPath() === "/") router.back();
    else router.replace("/", { transitionTypes: ["nav-back"] });
    sileo.success({ title: t("accountUpdated"), duration: 3400 });
  }}>
    <div className="photo-editor"><AccountPhoto photo={account.photo} name={account.name} />
      <Button className="photo-button" isIconOnly size="lg" aria-label={t("photo")} onPress={() => file.current?.click()}><Icon name="camera-1" /></Button>
      <input hidden ref={file} type="file" accept="image/*" onChange={async event => {
        const selected = event.target.files?.[0];
        if (!selected) return;
        setSource(selected); event.target.value = "";
      }} />
    </div>
    {source && <PhotoCrop source={source} close={()=>setSource(null)} apply={photo=>update("photo",photo)}/>}
    <label>{t("name")}<Input required maxLength={100} value={account.name} onChange={e => update("name", e.target.value)} /></label>
    <AccountPickers birth={account.birth} gender={account.gender} update={update} />
    <label>{t("email")}<Input type="email" readOnly={!offline} required={offline} value={account.email} onChange={e => update("email", e.target.value)} /></label>
    <p role="status">{status}</p>
    <footer className="settings-action"><Button type="submit" isDisabled={unchanged}>{t("update")}</Button></footer>
  </form>;
}
