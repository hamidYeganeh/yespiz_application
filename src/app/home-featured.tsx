"use client";

import { ProductImage } from "./menu/product-image";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useContext, useId, useRef, useState, type CSSProperties } from "react";
import { Heart } from "lucide-react";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { animate, motion, useMotionValue, type Variants } from "motion/react";
import { ForwardIcon } from "@/shared/icons/back-icon";
import { useCatalog } from "@/shared/use-catalog";
import { type MenuItem } from "@/shared/base-menu";
import { CatalogPreviewContext } from "./components/catalog-preview-context";
import { CardBasketControl } from "./menu/card-basket-control";
import { PizzaAtmosphere, PizzaCardIngredients, pizzaTone } from "./menu/pizza-ingredients";
import { useSavedDish } from "./menu/use-saved-dish";


const front = { x: 0, y: 0, rotate: 0, scale: 1 };
const rear = { x: 8, y: 18, rotate: 3, scale: .94 };
const duration = .54;
const deckStyle = { "--card-turn-duration": `${duration}s` } as CSSProperties;
type Turn = { from: number; direction: 1 | -1; startX: number };
const placements: Variants = {
  front: {
    ...front,
    transition: { type: "spring", stiffness: 275, damping: 27 },
  },
  rear: { ...rear, transition: { duration: 0 } },
  turning: ({ direction, startX }: Turn) => ({
    x: [startX, direction * 92, direction * 62, rear.x],
    y: [0, -21, -6, rear.y],
    rotate: [0, direction * 11, direction * 8, rear.rotate],
    scale: [1, .99, .94, rear.scale],
    transition: { duration, times: [0, .39, .58, 1], ease: "easeInOut" },
  }),
};

export function HomeFeatured() {
  const featured = useCatalog().menu.filter(item => item.key === "margherita" || item.key === "salamiPizza");
  const t = useTranslations("Application.home");
  const dish = useTranslations("Application.menu");
  const [deck, setDeck] = useState<{ active: number; turn: Turn | null }>({ active: 0, turn: null });
  const drag = useMotionValue(0);
  const reduce = useShouldReduceMotion();
  const suppressClick = useRef(false);

  function turnCard(direction: 1 | -1) {
    const startX = drag.get();
    drag.jump(0);
    setDeck(current => current.turn ? current : {
      active: (current.active + direction + featured.length) % featured.length,
      turn: reduce ? null : { from: current.active, direction, startX },
    });
  }

  return (
    <section className="home-feature" aria-labelledby="home-feature-title">
      <header className="home-feature-header">
        <h2 id="home-feature-title">{t("featuredPizza")}</h2>
        <button type="button" className="home-feature-switch"
          aria-label={t("nextFeatured")} aria-disabled={Boolean(deck.turn)} onClick={() => turnCard(-1)}>
          <ForwardIcon />
        </button>
      </header>
      <span className="sr-only" role="status">{dish(featured[deck.active].key)}</span>
      <motion.div className="home-feature-deck" style={deckStyle}
        onPointerDownCapture={() => { suppressClick.current = false; drag.stop(); }}
        onPan={(_, { offset }) => {
          if (deck.turn || Math.abs(offset.x) <= Math.abs(offset.y) || Math.abs(offset.x) < 10) return;
          suppressClick.current = true;
          if (!reduce) drag.set(Math.max(-48, Math.min(48, offset.x * .64)));
        }}
        onPanEnd={(event, { offset }) => {
          if (event.type !== "pointercancel" && Math.abs(offset.x) > 46 && Math.abs(offset.x) > Math.abs(offset.y)) {
            suppressClick.current = true;
            turnCard(offset.x < 0 ? -1 : 1);
          } else if (drag.get()) {
            void animate(drag, 0, { type: "spring", stiffness: 340, damping: 27 });
          }
        }}
        onClickCapture={event => {
          if (event.detail === 0 || !suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {featured.map((item, index) => {
          const active = index === deck.active;
          const placement = active ? "front" : index === deck.turn?.from ? "turning" : "rear";
          return <motion.div key={item.id} className="home-feature-layer" data-placement={placement}
            custom={deck.turn} variants={placements} initial={false}
            animate={reduce ? { ...(active ? front : rear), transition: { duration: 0 } } : placement}
            onAnimationComplete={definition => {
              if (definition === "turning" || (reduce && deck.turn)) setDeck(current => ({ ...current, turn: null }));
            }}>
            <motion.div style={{ x: active ? drag : 0 }}><FeaturedPizza item={item} active={active} /></motion.div>
          </motion.div>;
        })}
      </motion.div>
    </section>
  );
}

function FeaturedPizza({ item, active }: { item: MenuItem; active: boolean }) {
  const t = useTranslations("Application.menu");
  const format = useFormatter();
  const preview = useContext(CatalogPreviewContext);
  const anchor = useRef<HTMLAnchorElement>(null);
  const ingredientCaption = useId();
  const [saved, toggleSaved] = useSavedDish(item.id);
  const name = t(item.key);
  const artwork = item.angledPhoto;
  const price = (amount: number) => format.number(amount, { style: "currency", currency: "EUR", minimumFractionDigits: 0 });

  return <article className="home-feature-card" data-pizza-tone={pizzaTone(item.ingredients)} data-pizza-id={item.id} inert={!active}>
    <Link ref={anchor} href={`/menu/${item.id}/`} transitionTypes={["slide"]} className="pizza-art home-feature-link"
      aria-label={name} aria-describedby={ingredientCaption} onNavigate={event => {
        if (anchor.current && preview?.openProduct(item.id, anchor.current)) event.preventDefault();
      }}>
      <PizzaAtmosphere image={artwork} />
      <div className="home-feature-copy">
        <h3>{name}</h3>
        <PizzaCardIngredients ingredients={item.ingredients} captionId={ingredientCaption} />
      </div>
      <ProductImage className="home-feature-image" data-product-photo src={artwork} alt="" width={800} height={800}
        sizes="(max-width: 544px) 80vw, (min-width: 56rem) min(44vw, 560px), 400px" loading={active ? "eager" : "lazy"} />
    </Link>
    <button className="home-feature-save" type="button" aria-label={`${t("saveDish")} · ${name}`}
      aria-pressed={saved} onClick={toggleSaved}>
      <Heart size={20} aria-hidden="true" fill={saved ? "currentColor" : "none"} />
    </button>
    <footer className="home-feature-caption">
      <div className="home-feature-price">
        <small>{t("price")}</small>
        <strong>{price(item.price)}</strong>
        {item.originalPrice !== undefined && <del>{price(item.originalPrice)}</del>}
      </div>
      <CardBasketControl id={item.id} name={name} image={item.image} />
    </footer>
  </article>;
}
