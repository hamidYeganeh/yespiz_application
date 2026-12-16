"use client";

import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import { Tabs } from "@heroui/react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { tabHighlightTransition } from "@/app/components/tab-highlight";
import "./sliding-tabs.css";

// The tab or link owns selection and keyboard handling. The highlight only follows it.
export function TabHighlight({ value, className = "", children }: {
  value: string;
  className?: string;
  children: ReactNode;
}) {
  return <Highlight mode="parent" controlledItems value={value} click={false}
    containerClassName={className} className="tab-highlight"
    transition={tabHighlightTransition}>
    {children}
  </Highlight>;
}

export { HighlightItem as TabHighlightItem };

// Dock and category grids can be scaled or hidden. A cell index stays valid
// even when measuring their screen coordinates would return zero.
export function GridTabHighlight({ index, className, from }: {
  index: number;
  className: string;
  from?: number;
}) {
  const reduced = useReducedMotion();
  return <motion.span aria-hidden="true" className={`grid-tab-highlight ${className}`}
    initial={from === undefined || reduced ? false : { "--tab-index": from }}
    animate={{ "--tab-index": index }}
    transition={reduced ? { duration: 0 } : tabHighlightTransition} />;
}

// Match the Home/Menu track. Both panels travel one width, even when skipping a tab.
const panelTransition = { duration: .42, ease: [.36, 0, .34, 1] } as const;
const positions = {
  enter: (direction: number) => ({ transform: `translate3d(${direction * 100}%, 0, 0)` }),
  active: { transform: "translate3d(0%, 0, 0)" },
  exit: (direction: number) => ({ transform: `translate3d(${-direction * 100}%, 0, 0)` }),
};

function TabSlide({ direction, children }: { direction: number; children: ReactNode }) {
  const present = useIsPresent();
  return <motion.div className="tab-slide" inert={!present} custom={direction}
    variants={positions} initial="enter" animate="active" exit="exit" transition={panelTransition}>
    {children}
  </motion.div>;
}

export function SlidingTabPanels({ index, children }: { index: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [slide, setSlide] = useState({ index, direction: 1 });
  if (slide.index !== index) setSlide({ index, direction: index > slide.index ? 1 : -1 });

  return <div className="tab-panels">
    {/* Keep the same resting transform that Motion renders on the server. */}
    {reduced ? <div className="tab-slide" key={index} style={positions.active}>{children}</div> :
      <AnimatePresence initial={false} custom={slide.direction}>
        <TabSlide key={index} direction={slide.direction}>{children}</TabSlide>
      </AnimatePresence>}
  </div>;
}

export function SlidingTabList({ value, label, items, className, panelClassName, children }: {
  value: string;
  label: string;
  items: readonly (readonly [string, string, ReactNode?])[];
  className: string;
  panelClassName?: string;
  children: ReactNode;
}) {
  return <>
    <TabHighlight value={value} className="sliding-tabs">
      <Tabs.List aria-label={label} className={className}>
        {items.map(([key, text, icon]) => <Tabs.Tab key={key} id={key}>
          <HighlightItem asChild value={key}><span className="sliding-tab-label">{icon}{text}</span></HighlightItem>
        </Tabs.Tab>)}
      </Tabs.List>
    </TabHighlight>
    <SlidingTabPanels index={items.findIndex(([key]) => key === value)}>
      {/* Keep the outgoing panel visible until AnimatePresence finishes its exit. */}
      <Tabs.Panel id={value} className={panelClassName} shouldForceMount>{children}</Tabs.Panel>
    </SlidingTabPanels>
  </>;
}
