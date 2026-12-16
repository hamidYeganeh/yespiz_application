import Link from "next/link";
import { buttonVariants } from "@heroui/styles";
import type { ComponentProps } from "react";

export function ButtonLink({ className, size = "sm", variant = "secondary", ...props }: ComponentProps<typeof Link> & { size?: "sm" | "lg"; variant?: "primary" | "secondary" }) {
  return <Link {...props} className={buttonVariants({ variant, size, className })} />;
}
