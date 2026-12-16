"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useRef } from "react";
import { Pizza } from "@/shared/icons/icon";

export function InviteQr({ code, label }: { code: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // Reserve a four-module quiet zone and use high redundancy for the center badge.
    const element = canvas.current!;
    void QRCode.toCanvas(element, code, {
      version: 5, errorCorrectionLevel: "H", margin: 4, scale: 16,
      color: { dark: "#080808", light: "#fffcf4" },
    });
    // The renderer also sets inline pixel sizes. Keep only the bitmap resolution.
    element.style.removeProperty("width");
    element.style.removeProperty("height");
  }, [code]);

  return <div className="invite-art">
    <Image src="/profile/invite-orbit.webp" alt="" width={1024} height={1024} unoptimized />
    <canvas ref={canvas} role="img" aria-label={label} />
    <span className="invite-badge" aria-hidden><Pizza /></span>
  </div>;
}
