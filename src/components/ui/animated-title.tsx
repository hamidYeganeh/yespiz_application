"use client";

import { useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode } from "react";
import "./animated-title.css";

const graphemes = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

type TitleProps = Omit<ComponentPropsWithRef<"h1">, "children"> & {
  as?: "h1" | "h2";
  children: string;
  icon?: ReactNode;
  delay?: number;
};

// The router also reads innerText on navigation. Keep the title in the DOM only once.
export function AnimatedTitle({ as: Heading = "h1", children, icon, delay, ...props }: TitleProps) {
  return <Heading {...props} aria-label={children}>
    {icon}<TitleLetters delay={delay}>{children}</TitleLetters>
  </Heading>;
}

export function TitleLetters({ children, delay = 0 }: { children: string; delay?: number }) {
  const title = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = title.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Let the new screen paint before starting the stagger, including on Activity restores.
    node.dataset.motion = "waiting";
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => { node.dataset.motion = "playing"; });
    });
    return () => {
      cancelAnimationFrame(frame);
      delete node.dataset.motion;
    };
  }, [children]);
  const stagger = Math.min(30, 365 / Math.max(1, children.length - 1));
  return <span ref={title} key={children} className="animated-title" aria-hidden="true">
    {Array.from(children.matchAll(/\S+|\s+/gu), match => {
      const word = match[0];
      if (!word.trim()) return word;
      const letters = graphemes ? Array.from(graphemes.segment(word), part => part.segment) : Array.from(word);
      return <span key={match.index}>
        {letters.map((letter, i) => <span key={i}
          style={{ animationDelay: `${Math.round(delay + (match.index + i) * stagger)}ms` }}>{letter}</span>)}
      </span>;
    })}
  </span>;
}
