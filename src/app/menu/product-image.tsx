"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

// Keep the image itself as the animation target for the card-to-dish transition.
export function ProductImage({ src, alt, ...props }: Omit<ImageProps, "onLoad" | "onError">) {
  const [settled, setSettled] = useState<ImageProps["src"]>();
  const finish = () => setSettled(src);
  return <Image {...props} src={src} alt={alt} data-photo-loading={settled !== src || undefined}
    onLoad={finish} onError={finish} />;
}
