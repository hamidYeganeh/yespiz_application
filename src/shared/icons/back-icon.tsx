import { ChevronLeft, ChevronRight } from "lucide-react";

export function BackIcon() {
  return <ChevronLeft size={22} strokeWidth={2.2} strokeLinejoin="miter" strokeLinecap="square" aria-hidden="true" />;
}

export function ForwardIcon({ size = 22 }: { size?: number }) {
  return <ChevronRight size={size} strokeWidth={2.2} strokeLinejoin="miter" strokeLinecap="square" aria-hidden="true" />;
}
