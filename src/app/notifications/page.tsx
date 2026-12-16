import { PageTransition } from "../components/page-transition";
import { Header, NotificationList } from "./notifications";

export default function NotificationsPage() {
  return <PageTransition effect="slide" pageKey="notifications">
    <main className="notifications-page min-h-dvh bg-surface px-(--page-gutter) py-4">
      <Header />
      <NotificationList />
    </main>
  </PageTransition>;
}
