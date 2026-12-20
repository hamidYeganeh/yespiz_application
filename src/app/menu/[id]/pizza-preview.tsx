import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import Image from "next/image";
import { PizzaSteam } from "../../components/pizza-steam";
import type { Changes } from "@/shared/recipe-rules";

export function PizzaPreview({ image, changes, scrollContainer }: {
  image: string;
  changes: Changes;
  scrollContainer?: RefObject<HTMLDivElement | null>;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const portions = [changes.mozzarella, Math.max(0, changes.neapolitan ?? 0) + Math.max(0, changes.calabrian ?? 0),
    changes.tomatoSauce, changes.freshBasil];

  useEffect(() => {
    const preview = stage.current;
    const hero = preview?.parentElement;
    if (!preview || !hero) return;
    const container = scrollContainer?.current;
    const target = container ?? window;
    let distance = 1;
    let compactScale = 1;
    let previous = -1;

    const update = () => {
      const offset = container?.scrollTop ?? window.scrollY;
      const progress = Math.min(1, Math.max(0, offset / distance));
      if (progress === previous) return;
      previous = progress;
      // Anchor the entire scene to the crust, including any toppings in flight.
      const eased = progress * (1.25 - .25 * progress);
      preview.style.setProperty("--pizza-scale", String(1 - (1 - compactScale) * eased));
      // Scroll offsets may round down to whole pixels at the end of the page.
      hero.toggleAttribute("data-pinned", offset >= distance - 1);
    };
    const measure = () => {
      const style = getComputedStyle(hero);
      const headerOffset = parseFloat(style.getPropertyValue("--pantry-offset")) || 0;
      distance = Math.max(1, headerOffset - parseFloat(style.top));
      const available = preview.offsetTop + preview.offsetHeight - distance - parseFloat(style.paddingTop);
      // Reserve the extra room on tall phones for toppings falling from above.
      const pizzaHeight = Math.min(184, Math.max(0, available));
      compactScale = Math.min(1, pizzaHeight / Math.max(1, preview.offsetHeight));
      previous = -1;
      update();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    observer.observe(preview);
    measure();
    window.addEventListener("resize", measure);
    target.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      target.removeEventListener("scroll", update);
    };
  }, [scrollContainer]);

  return <div className="pantry-stage" ref={stage} aria-hidden="true">
    <PizzaSteam scene="dish" className="pantry-steam" />
    <div className="pantry-pizza">
      <Image data-product-photo src={image} width={540} height={540} alt="" loading="eager" />
      {portions.map((count, i) => Array.from({ length: Math.max(0, count ?? 0) }, (_, portion) =>
        <div className={`pantry-layer layer-${i}`} key={`${i}-${portion}`}>
          {Array.from({ length: [8, 4, 5, 3][i] }, (_, n) => {
            const seed = n + portion * 8 + i * 29;
            const angle = seed * 2.4;
            const radius = 12 + (seed * 13 % 23);
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            // Start just above the far crust. Undo the pizza's tilt and
            // rotation so gravity points down the screen for every piece.
            const fall = 57 + y * .974 - x * .225 + (seed * 7 % 10);
            return <i key={n} style={{
              left: `${50 + x}%`, top: `${50 + y}%`,
              "--drop-x": `${fall * .225 - x * .35}cqw`,
              "--drop-y": `${-fall * .974 - x * .08}cqw`,
              "--spin": `${(seed % 2 ? 1 : -1) * (22 + seed * 17 % 49)}deg`,
              "--angle": `${i === 2 ? seed * 73 % 56 - 15 : seed * 73 % 360}deg`,
              "--delay": `${n * (i === 0 ? 36 : 63) + seed * 17 % 35}ms`,
              "--duration": `${310 + 36 * Math.sqrt(fall)}ms`,
            } as CSSProperties} />;
          })}
        </div>))}
    </div>
  </div>;
}
