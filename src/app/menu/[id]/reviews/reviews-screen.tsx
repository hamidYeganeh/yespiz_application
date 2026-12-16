"use client";
import { AnimatedTitle } from "@/components/ui/animated-title";

import { RatingStars } from "../../../components/rating-stars";
import { PageTransition, PageTransitionShared } from "../../../components/page-transition";
import { BackIcon } from "@/shared/icons/back-icon";
import Image from "next/image";
import { BackLink } from "../../../components/back-link";
import { useTranslations } from "next-intl";
import { SpinningCounter } from "./spinning-counter";
import { EmojiReactions } from "../../../components/EmojiReactions";
import { ProgressBar } from "@heroui/react/progress-bar";
import { Card } from "@heroui/react/card";
import type { MenuItem } from "../catalog";
import { ProgressiveBlur } from "../progressive-blur";
import "./reviews.css";

export const dishReviews = [
  { key: "review1", name: "Henry, Arthur", avatar: "/menu/reviewer-1.webp", stars: 5, days: 8 },
  { key: "review2", name: "Esther Howard", avatar: "/menu/reviewer-2.webp", stars: 4, days: 7 },
  { key: "review3", name: "Sofia", avatar: "/menu/reviewer-3.webp", stars: 5, days: 6 },
] as const;

export function ReviewsScreen({ dish }: { dish: MenuItem }) {
  const t = useTranslations("Application.menu");
  return (
    <PageTransition effect="slide"><main className="ratings-page">
      <header>
        <ProgressiveBlur direction="top" />
        <BackLink href={`/menu/${dish.id}`} aria-label={t(dish.key)}>
          <BackIcon />
        </BackLink>
        <AnimatedTitle>{t("reviewTitle")}</AnimatedTitle>
      </header>
      <ReviewsContent dish={dish} />
    </main></PageTransition>
  );
}

export function ReviewsContent({ dish }: { dish: MenuItem }) {
  const t = useTranslations("Application.menu");
  const id = dish.id;
  return (
    <div className="reviews-content">
      <section className="rating-overview" aria-label={t("reviewTitle")}>
        <div className="rating-average">
          <strong><PageTransitionShared name={`review-score-${id}`}><SpinningCounter value={dish.rating} /></PageTransitionShared></strong>
          <RatingStars value={dish.rating} />
          <span className="review-count">
            <span>(</span><PageTransitionShared name={`review-count-${id}`}><SpinningCounter value={dish.ratings} /></PageTransitionShared>
            <span className="review-count-label">{t("reviews").toLocaleLowerCase()})</span>
          </span>
        </div>
        <ol className="rating-bars" reversed>
          {dish.starCounts.map((count, index) => (
            <li key={index}>
              <b>{5 - index}</b>
              <ProgressBar aria-label={`${5 - index} ★`} value={count} maxValue={dish.ratings} size="sm" color="accent">
                <ProgressBar.Track><ProgressBar.Fill className="rating-bar-fill" /></ProgressBar.Track>
              </ProgressBar>
            </li>
          ))}
        </ol>
      </section>
      {dishReviews.map(({ key, name, avatar, stars, days }) => (
        <article className="review-entry" key={key}>
          <Card className="rating-card">
            <Card.Header>
              <Image src={avatar} alt="" width={32} height={32} />
              <h2 className="card__title">{name}</h2>
              <RatingStars value={stars} />
            </Card.Header>
            <Card.Content>{t(key)}</Card.Content>
            <Card.Footer>
              <small>{t("days", { count: days })}</small>
            </Card.Footer>
          </Card>
          <EmojiReactions reviewId={`${id}-${key}`} />
        </article>
      ))}
    </div>
  );
}
