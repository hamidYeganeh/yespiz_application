import Image from "next/image";

export const yespizWordmark = "/brand/yespiz-wordmark.png";

export function BrandLogo({ className, alt = "Yespiz" }: { className?: string; alt?: string }) {
  return <Image src={yespizWordmark} className={className} width={528} height={176} alt={alt} loading="eager" />;
}
