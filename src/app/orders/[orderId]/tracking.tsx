"use client";
import { BackIcon } from "@/shared/icons/back-icon";
import { shoppingStorage } from "@/lib/app-entry";

import { startTransition, useEffect, useState, useSyncExternalStore } from "react";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { useRouter } from "next/navigation";
import { CancelOrderSheet } from "./cancel/cancel-order";
import Image from "next/image";
import { BackLink } from "../../components/back-link";
import { useTranslations } from "next-intl";
import { SlidingNumber } from "@animate-ui/react/primitives/texts/sliding-number";
import { Modal } from "@heroui/react/modal";
import { Button, buttonVariants } from "@heroui/react/button";
import { Card } from "@heroui/react/card";
import { Icon } from "@/shared/icons/icon";
import { Link as HeroLink } from "@heroui/react/link";
import {
  PageTransition,
  PageTransitionShared,
} from "../../components/page-transition";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { Bike, Check, ChevronRight, ChefHat, History, House, MessageCircle, Phone, ShoppingBag, Star, Store, Clock3, X } from "lucide-react";
import { orderNumber } from "../order-href";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { DeliveryMap } from "./delivery-map";
import { kitchenFor } from "../../profile/delivery-area";
import { demoDuration, milestones, type StoredOrder } from "../order-data";
import { trackingStart } from "../use-order";

const stageIcons = [ChefHat, ShoppingBag, Bike, House];
const name = "Rayford Chenail",
  model = "Yamaha MX King",
  plate = "HSW 4736 XK",
  phone = "+1-202-555-0161";

function Portrait({ size }: { size: number }) {
  return (
    <Image
      className="driver-portrait"
      src="/orders/driver.webp"
      alt=""
      width={size}
      height={size}
    />
  );
}

function subscribeOrder(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("order-cancelled", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("order-cancelled", listener);
  };
}

export function OrderTracking({ orderId, order }: { orderId: string; order?: StoredOrder }) {
  const t = useTranslations("Application.order");
  const backLabel = useTranslations("Application.profile")("back");
  const [profile, setProfile] = useState(false);
  const [avatarSource, setAvatarSource] = useState("courier-card-avatar");
  const [portraitOpen, setPortraitOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const showProfile = (open: boolean, source = "courier-card-avatar") =>
    startTransition(() => {
      if (open) setAvatarSource(source);
      setProfile(open);
    });
  const key = `yespiz-cancelled-${orderId}`;
  const cancelled = useSyncExternalStore(
    subscribeOrder,
    () => shoppingStorage().getItem(key) === "yes",
    () => false,
  );
  const [history, setHistory] = useState(false);
  const [progress, setProgress] = useState(0);
  const [started, setStarted] = useState(0);
  const closeLabel = useTranslations("Application.checkout")("close");
  const reduce = useShouldReduceMotion();
  const date = order?.date;
  const scheduledAt = order?.scheduledAt;
  useEffect(() => {
    const startKey = "yespiz-tracking-start-" + orderId;
    const start = trackingStart({ reference: orderId, scheduledAt, date: date ?? "" }) || Date.now();
    shoppingStorage().setItem(startKey, String(start));
    const stopped = cancelled ? Number(shoppingStorage().getItem(key + "-at")) || start : 0;
    const tick = () => {
      setStarted(start);
      const fraction = Math.min(1, Math.max(0, ((stopped || Date.now()) - start) / demoDuration));
      setProgress(fraction);
      if (fraction === 1 && !cancelled) {
        shoppingStorage().setItem("yespiz-delivered-" + orderId, "yes");
        window.dispatchEvent(new Event("storage"));
      } else if (!cancelled) timer = window.setTimeout(tick, reduce ? 1000 : 200);
    };
    let timer = window.setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [orderId, cancelled, key, reduce, date, scheduledAt]);
  const scheduled = Boolean(scheduledAt && progress === 0);
  const reached = scheduled ? [] : milestones.filter(step => step.at <= progress);
  const state = reached.at(-1) ?? milestones[0];
  const pickup = milestones[1].at;
  const hasDriver = !cancelled && progress >= pickup && progress < 1;
  const journey = Math.max(0, (progress - pickup) / (1 - pickup));
  const seconds = Math.ceil((1 - progress) * demoDuration / 1000);
  const stage = Math.max(0, reached.length - 1);
  const status = cancelled ? "cancelled" : scheduled ? "scheduled" : state.label;
  return (
    <main className="order-screen">
      <PageTransition
        effect="slide"
        pageKey={profile ? "driver" : "tracking"}
        className="order-view"
      >
        {profile ? (
          <>
            <header className="driver-header">
              <Button
                size="lg"
                isIconOnly
                aria-label={t("tracking")}
                onPress={() => showProfile(false)}
              >
                <BackIcon />
              </Button>
              <AnimatedTitle>{t("profile")}</AnimatedTitle>
            </header>
            <div className="driver-identity">
              <button className="portrait-trigger" aria-label={t("viewPortrait",{name})} onClick={()=>setPortraitOpen(true)}>
              <PageTransitionShared
                name={avatarSource}
                className="courier-avatar"
              >
                <Portrait size={116} />
              </PageTransitionShared></button>
              <h2>
                <PageTransitionShared name="courier-name">
                  {name}
                </PageTransitionShared>
              </h2>
              <div>
                {phone}{" "}
                <Button
                  variant="ghost"
                  size="lg"
                  isIconOnly
                  aria-label={t("copy")}
                  onPress={async () => {
                    try {
                      await navigator.clipboard.writeText(phone);
                      setCopied(true);
                    } catch {
                      window.prompt(t("copy"), phone);
                    }
                  }}
                >
                  <Icon name={copied ? "check" : "copy-1"} />
                </Button>
              </div>
            </div>
            <div className="driver-stats">
              {(
                [
                  ["star-full", "4.8", "ratings"],
                  ["shopping-bag", "425", "orders"],
                  ["clock", "4", "years"],
                ] as const
              ).map(([icon, value, label]) => (
                <Card key={label}>
                  <Icon name={icon} />
                  <strong><SlidingNumber number={Number(value)} decimalPlaces={label === "ratings" ? 1 : 0} inView /></strong>
                  <span>{t(label)}</span>
                </Card>
              ))}
            </div>
            <Card className="driver-details">
              <dl>
                {(
                  [
                    ["since", t("date")],
                    ["model", model],
                    ["plate", plate],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt>{t(label)}</dt>
                    <dd>
                      {label === "since" ? (
                        value
                      ) : (
                        <PageTransitionShared name={`courier-${label}`}>
                          {value}
                        </PageTransitionShared>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          </>
        ) : (
          <>
            <BackLink
              className="tracking-back"
              href="/orders"
              aria-label={backLabel}
            >
              <BackIcon />
            </BackLink>
            <div className="tracking-heading">
              <strong>{t("tracking")}</strong><span>#{orderNumber(orderId)}</span>
            </div>
            <button type="button" className="tracking-history" aria-label={t("history")} aria-haspopup="dialog"
              onClick={() => setHistory(true)}><History size={21} /></button>
            <DeliveryMap progress={journey} destination={order?.point} kitchenId={order?.kitchenId}
              openDriver={hasDriver ? () => showProfile(true, "courier-pin-avatar") : undefined}
            />
            <section className="delivery-sheet">
              <div className="tracking-status">
                <div>
                  <span className="tracking-kicker">{t("deliveryStatus")}</span>
                  <AnimatedTitle aria-live="polite">{t(status)}</AnimatedTitle>
                </div>
                {!cancelled && progress < 1 && started > 0 && <div className="tracking-eta">
                  <Clock3 size={16} aria-hidden />
                  {scheduled ? <time>{new Date(started).toLocaleTimeString(document.documentElement.lang, {hour:"2-digit",minute:"2-digit"})}</time> :
                    <time aria-label={t("remaining", {seconds})}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</time>}
                </div>}
              </div>
              <button type="button" className="tracking-steps" aria-haspopup="dialog" aria-label={t("history")} onClick={() => setHistory(true)}>
                {milestones.map(({label, at}, i) => {
                  const Symbol = stageIcons[i]!;
                  const fill = i === 0 ? 0 : Math.max(0, Math.min(1, (progress - milestones[i - 1]!.at) / (at - milestones[i - 1]!.at)));
                  return <span key={label} data-state={scheduled ? "next" : i < stage ? "done" : i === stage ? "current" : "next"}>
                    {i > 0 && <i><span style={{transform: `scaleX(${fill})`}} /></i>}
                    <b>{i < stage ? <Check size={17} strokeWidth={3} /> : <Symbol size={18} />}</b>
                  </span>;
                })}
              </button>
              {hasDriver ? <button
                className="driver-row"
                onClick={() => showProfile(true)}
              >
                <PageTransitionShared
                  name="courier-card-avatar"
                  className="courier-avatar"
                >
                  <Portrait size={52} />
                </PageTransitionShared>
                <span>
                  <b>
                    <PageTransitionShared name="courier-name">
                      {name}
                    </PageTransitionShared>
                  </b>
                  <small>
                    <PageTransitionShared name="courier-model">
                      {model}
                    </PageTransitionShared>
                  </small>
                </span>
                <span>
                  <b>
                    <Star size={14} fill="currentColor" /> 4.8
                  </b>
                  <small>
                    <PageTransitionShared name="courier-plate">
                      {plate}
                    </PageTransitionShared>
                  </small>
                </span>
                <ChevronRight size={17} />
              </button> : <div className="tracking-pickup">
                <Store size={23} /><span><b>Yespiz</b><small>{kitchenFor(order?.point, order?.kitchenId)?.name ?? "Bauernmarkt"} · {t("city")}</small></span>
              </div>}
            </section>
          </>
        )}
      </PageTransition>
      <footer className="contact-footer">
        <div>
          <Button
            variant="danger"
            className="cancel-order"
            isDisabled={cancelled || progress >= 1}
            aria-haspopup="dialog"
            onPress={() => setCancelOpen(true)}
          >
            <X size={16} />
            {t(cancelled ? "cancelled" : "cancel")}
          </Button>
          {hasDriver && <HeroLink className={buttonVariants({variant:"secondary",className:"call-driver"})} href={`tel:${phone}`} aria-label={t("call")}>
            <Phone size={20} />
          </HeroLink>}
          <HeroLink className={buttonVariants({variant:"primary"})} href={`sms:${phone}`} aria-label={t("message")}>
            <MessageCircle size={19} />{t("chat")}
          </HeroLink>
        </div>
      </footer>
      <Modal.Backdrop isOpen={portraitOpen} onOpenChange={setPortraitOpen} isDismissable>
        <Modal.Container><Modal.Dialog className="portrait-lightbox" aria-label={name}>
          <Modal.CloseTrigger data-android-back="" /><Image src="/orders/driver.webp" alt={name} width={480} height={480} />
        </Modal.Dialog></Modal.Container>
      </Modal.Backdrop>

      {history && <BottomSheet title={t("history")} fitContent closeLabel={closeLabel} onClose={() => setHistory(false)}>
        {() => <ol className="order-timeline">
          {scheduled && !cancelled && <li><Clock3 size={19} />{t("scheduled")}</li>}
          {reached.map((step, index) => {
            const Symbol = stageIcons[index]!;
            const at = new Date(started + demoDuration * step.at);
            return <li key={step.label} style={{animationDelay: `${index * 50}ms`}}>
              <Symbol size={19} />{t(step.label)}
              <time dateTime={at.toISOString()}>{at.toLocaleTimeString(document.documentElement.lang,{hour:"2-digit",minute:"2-digit"})}</time>
            </li>;
          })}
          {cancelled && <li><X size={19} />{t("cancelled")}</li>}
        </ol>}
      </BottomSheet>}
      {cancelOpen && <CancelOrderSheet orderId={orderId} onClose={() => setCancelOpen(false)}
        onCancelled={() => router.replace("/orders/?tab=cancelled")} />}
    </main>
  );
}
