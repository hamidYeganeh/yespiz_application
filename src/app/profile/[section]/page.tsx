import { ProfileSettings } from "../profile-menu";
import { notFound } from "next/navigation";
import { profileSections } from "../sections";
import { ProfileSectionScreen } from "../profile-section-screen";

export default async function ProfileSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const key = profileSections.find(id => id === section);
  if (!key || key === "offers") notFound();
  if (key === "settings") return <ProfileSettings />;
  if (key === "language" || key === "sounds" || key === "logout") return <ProfileSettings initialSheet={key} />;
  return <ProfileSectionScreen section={key} />;
}

export function generateStaticParams() {
  return profileSections.filter(section => section !== "offers").map(section => ({ section }));
}
