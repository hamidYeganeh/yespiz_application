"use client";

import { Button, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import { BottomSheet } from "./xevrion-stacked-drawer";

export function CardSheet({ open, close, save }: {
  open: boolean;
  close: () => void;
  save: (lastFour: string) => void;
}) {
  const t = useTranslations("Application.settings");
  const checkout = useTranslations("Application.checkout");
  if (!open) return null;

  return <BottomSheet fitContent title={t("addCard")} closeLabel={checkout("close")} onClose={close}>
    {dismiss => <form className="settings-form" onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const [month, year] = String(fields.get("expiry")).split("/").map(Number);
      if (new Date(2000 + year!, month!, 1).getTime() <= Date.now()) {
        const input = event.currentTarget.elements.namedItem("expiry") as HTMLInputElement;
        input.setCustomValidity(t("expiredCard"));
        input.reportValidity();
        return;
      }
      save(String(fields.get("number")).replace(/ /g, "").slice(-4));
      dismiss();
    }}>
      <label>{t("cardNumber")}
        <Input name="number" required inputMode="numeric" autoComplete="cc-number"
          pattern="(?:[0-9] ?){12,18}[0-9]" maxLength={23} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>{t("expiration")}
          <Input name="expiry" required inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY"
            maxLength={5} pattern="(0[1-9]|1[012])/[0-9]{2}" onInput={event => {
              const input = event.currentTarget;
              input.setCustomValidity("");
              const digits = input.value.replace(/\D/g, "").slice(0, 4);
              input.value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
            }} />
        </label>
        <label>CVV
          <Input name="cvv" required type="password" inputMode="numeric" autoComplete="cc-csc"
            pattern="[0-9]{3,4}" maxLength={4} />
        </label>
      </div>
      <footer className="settings-action pb-0">
        <Button fullWidth type="submit">{t("save")}</Button>
      </footer>
    </form>}
  </BottomSheet>;
}
