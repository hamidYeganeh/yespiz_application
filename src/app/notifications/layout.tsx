export default function NotificationsLayout({ children }: { children: React.ReactNode }) {
  return <div className="notifications-layout mx-auto max-w-(--app-width) text-surface-foreground [&_.freud-icon]:text-current [&_.freud-icon]:filter-none">{children}</div>;
}
