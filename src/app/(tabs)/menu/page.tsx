import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Application.menu");
  return { title: `Yespiz · ${t("menuTitle")}` };
}

export default function MenuPage() {
  return null;
}
