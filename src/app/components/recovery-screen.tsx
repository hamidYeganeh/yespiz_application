"use client";

import { useTransition } from "react";
import Image from "next/image";
import { Button } from "@heroui/react";
import { House, RotateCw, SearchX, Unplug } from "lucide-react";
import { useTranslations } from "next-intl";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { BrandLogo } from "./brand-logo";
import { ButtonLink } from "./button-link";
import "./recovery-screen.css";

export function RecoveryScreen({ retry }: { retry?: () => void }) {
  const t = useTranslations("Application.recovery");
  const [pending, startTransition] = useTransition();
  const Badge = retry ? Unplug : SearchX;

  return <main className="app-recovery">
    <BrandLogo className="recovery-brand" />
    <div className="recovery-message">
      <div className="recovery-art" aria-hidden="true">
        <Image src="/menu/products/margherita.webp" alt="" width={420} height={420} loading="eager" />
        <span><Badge size={26} /></span>
      </div>
      <AnimatedTitle>{t(retry ? "failed" : "notFound")}</AnimatedTitle>
      <p>{t(retry ? "failedHelp" : "notFoundHelp")}</p>
    </div>
    <div className="recovery-actions">
      {retry && <Button size="lg" isPending={pending} onPress={() => startTransition(retry)}>
        <RotateCw aria-hidden="true" size={19} />{t("retry")}
      </Button>}
      <ButtonLink href="/" size="lg" variant={retry ? "secondary" : "primary"}>
        <House aria-hidden="true" size={19} />{t("home")}
      </ButtonLink>
    </div>
  </main>;
}
