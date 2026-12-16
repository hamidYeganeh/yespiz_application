import { PageTransition } from "../../components/page-transition";
import { notFound } from "next/navigation";
import { Header, Notice } from "../notifications";
import { notifications } from "../notification-data";

export default async function NotificationPage({ params }: { params: Promise<{ notificationId: string }> }) {
  const { notificationId } = await params;
  const item = notifications.find(notification => notification.id === notificationId);
  if (!item) notFound();
  return <PageTransition effect="slide" pageKey={notificationId}><main className="notifications-page min-h-dvh bg-surface px-(--page-gutter) py-4"><Header item={item} /><Notice item={item} /></main></PageTransition>;
}

export async function generateStaticParams() { return notifications.map(({id}) => ({notificationId: id})); }
