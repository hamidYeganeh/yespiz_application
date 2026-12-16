import Image from "next/image";
import type { Drink } from "@/shared/base-menu";

export function DrinkImage({ drink }: { drink: Drink }) {
  return <Image src={drink.image} width={52} height={52} alt="" />;
}
