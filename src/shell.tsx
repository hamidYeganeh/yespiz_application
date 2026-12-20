import type { FC, ReactNode } from "react";

// The app uses the original in-screen navigation, dock and drawers.
// The website build resolves @/shell to its own navigation and styles.
export function Shell({ children }: { children: ReactNode }) {
  return children;
}

export const SiteHeader: FC<{ openBasket: () => void; inactive?: boolean }> = () => null;
export const SiteFooter: FC<{ inactive?: boolean }> = () => null;
