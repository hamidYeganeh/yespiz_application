import { useFormatter, useTranslations } from "next-intl";
import { menu } from "../../menu/[id]/catalog";
import { useCatalog } from "@/shared/use-catalog";
import { offerAmount, offerCode } from "../../payment/discount";

const promotionalItems = menu.filter(item => item.promo);
export const offerIds = ["basket-discount", ...promotionalItems.map(item => item.id)];
export function useTickets() {
  const t = useTranslations("Application.offerTicket");
  const dish = useTranslations("Application.menu");
  const fmt = useFormatter();
  const money = (value: number) => fmt.number(value, {style:"currency", currency:"EUR", minimumFractionDigits:0, maximumFractionDigits:2});
  return [
    {
      id: "basket-discount", title: t("basket"), kind: t("voucher"), image: null, product: null,
      facts: [[t("save"), money(offerAmount)], [t("use"), t("checkout")]],
      code: offerCode, href: "/payment",
    },
    ...useCatalog().menu.filter(item => item.promo).map(item => ({
      id: item.id, title: dish(item.key), kind: t("special"), image: item.image, product: item,
      facts: [[t("price"), money(item.price)]],
      code: "", href: "/menu/" + item.id,
    })),
  ];
}
export type Ticket = ReturnType<typeof useTickets>[number];
