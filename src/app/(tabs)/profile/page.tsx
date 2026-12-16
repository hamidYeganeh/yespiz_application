import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Application.home");
  return { title: `Yespiz · ${t("profile")}` };
}

export default function ProfilePage() {
  return null;
}
