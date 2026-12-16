import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Application.home");
  return { title: `Yespiz · ${t("orders")}` };
}

export default function OrdersPage() {
  return null;
}
