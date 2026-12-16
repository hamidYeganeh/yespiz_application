"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, type ReactNode } from "react";
import "./split-field.css";

export type CodePhase = "type" | "check" | "ok" | "no";

const sweep = .085;
const gather = .32;
const gap = 10;
const radius = 16;
const ease = [.22, 1, .36, 1] as const;
const still = { duration: 0 };

// Keep the phase visible even when the demo verification resolves immediately.
export function holdCodePhase(phase: "check" | "ok") {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = phase === "check" ? (reduced ? 0 : 300) : (reduced ? 400 : 920);
  return new Promise<void>(resolve => setTimeout(resolve, duration));
}

type Props = {
  code: string;
  length: number;
  phase: CodePhase;
  verified: string;
  children: ReactNode;
};

export function SplitField({ code, length, phase, verified, children }: Props) {
  const id = "otp-" + useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const joined = phase === "ok";
  const opening = (i: number) => gather + i * sweep;
  const seam = (i: number) => reduced ? still : joined
    ? { type: "spring" as const, stiffness: 360, damping: 30, delay: Math.max(0, Math.min(i, length - i) - 1) * .055 }
    : { type: "spring" as const, stiffness: 430, damping: 23, mass: .8, delay: opening(i) };

  // Each cell is a fraction of the row. Its two edges follow the adjacent cuts,
  // so the field stays connected even when the viewport changes mid-animation.
  return <div className="split-field" data-phase={phase} dir="ltr">
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id={id} x="-10%" y="-45%" width="120%" height="190%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="soft" />
        <feColorMatrix in="soft" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10" result="shape" />
        <feMorphology in="shape" operator="erode" radius="1.5" result="inside" />
        <feComposite in="shape" in2="inside" operator="out" result="edge" />
        <feFlood className="split-rim" result="rim-color" />
        <feComposite in="rim-color" in2="edge" operator="in" result="rim" />
        <feFlood className="split-fill" result="well-color" />
        <feComposite in="well-color" in2="inside" operator="in" result="well" />
        <feMerge><feMergeNode in="well" /><feMergeNode in="rim" /></feMerge>
      </filter>
    </svg>
    <div aria-hidden="true" className="split-layer" style={{ filter: "url(#" + id + ")" }}>
      {Array.from({ length }, (_, i) => {
        const closed = { left: i ? -radius - 2 : 0, right: i < length - 1 ? -radius - 2 : 0 };
        const open = { left: gap * i / length, right: gap * (length - 1 - i) / length };
        return <span className="split-part" key={i}>
          <motion.span className="split-shape" style={{ borderRadius: radius }}
            initial={reduced ? false : closed} animate={joined ? closed : open}
            transition={{ left: seam(i), right: seam(i + 1) }} />
        </span>;
      })}
    </div>

    {!reduced && <div aria-hidden="true" className="split-lights">
      {joined ? <motion.span key="shine" className="split-shine"
        initial={{ x: "-100%" }} animate={{ x: "250%" }}
        transition={{ duration: .68, delay: .22, ease: [.4, 0, .2, 1] }} /> :
        <>
          {Array.from({ length: length - 1 }, (_, i) =>
            <motion.span key={i} className="split-flash" style={{ left: (i + 1) * 100 / length + "%" }}
              initial={{ opacity: 0, scaleY: .5 }} animate={{ opacity: [0, 1, 0], scaleY: [.5, 1.15, 1.15] }}
              transition={{ duration: .42, delay: opening(i + 1), times: [0, .25, 1], ease: "easeOut" }} />)}
          <motion.span className="split-sweep" initial={{ left: 0, opacity: 0 }}
            animate={{ left: "100%", opacity: [0, 1, 1, 0] }}
            transition={{ duration: length * sweep, delay: gather, ease: "linear", times: [0, .08, .9, 1] }} />
        </>}
    </div>}

    <div className="split-layer" aria-hidden="true">
      {Array.from({ length }, (_, i) => {
        const digit = code[i];
        const active = phase === "type" && code.length === i;
        const x = gap * (i - (length - 1) / 2) / length;
        return <span key={i} className="split-part">
          <motion.span className="split-slot" data-active={active || undefined}
            style={{ left: gap * i / length, right: gap * (length - 1 - i) / length, borderRadius: radius }}
            initial={reduced ? false : { x: -x }} animate={{ x: joined ? -x : 0 }} transition={seam(i)}>
            {!joined && <motion.span className="split-dot-track"
              initial={reduced ? false : { x: "calc(" + (-100 * i - 50) + "% + " + (16 + i * 13 - i * gap) + "px)" }}
              animate={{ x: "calc(0% + 0px)" }}
              transition={reduced ? still : { type: "spring", stiffness: 520, damping: 40, delay: i * .024 }}>
              {!digit && <span className="split-dot" />}
            </motion.span>}
            <span className="split-caret" />
            <AnimatePresence initial={false} custom={joined}>
              {digit && !joined && <motion.span key={digit} className="otp-digit"
                initial={reduced ? false : { opacity: 0, y: 12, scale: .7, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                transition={reduced ? still : { type: "spring", stiffness: 520, damping: 26 }}
                exit="gone" variants={{ gone: (accepted: boolean) => accepted && !reduced ? {
                  x: ((length - 1) / 2 - i) * 100 + "%", opacity: 0, scale: .3, filter: "blur(3px)",
                  transition: { duration: .3, delay: Math.min(i, length - i - 1) * .03, ease: [.5, 0, .75, .3] },
                } : { opacity: 0, scale: .6, transition: { duration: reduced ? 0 : .16 } } }}>
                <span style={{ animationDelay: i * .08 + "s" }}>{digit}</span>
              </motion.span>}
            </AnimatePresence>
          </motion.span>
        </span>;
      })}
    </div>
    {joined && <motion.span aria-hidden="true" className="split-ok"
      initial={reduced ? false : { opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }}
      transition={reduced ? still : { duration: .26, delay: .24, ease }}>
      <svg viewBox="0 0 16 16" width="22" height="22" fill="none">
        <motion.path d="M3.2 8.4l3.1 3.1 6.5-7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }}
          transition={reduced ? still : { duration: .34, delay: .28, ease: [.3, 0, .1, 1] }} />
      </svg>{verified}
    </motion.span>}
    {children}
  </div>;
}
