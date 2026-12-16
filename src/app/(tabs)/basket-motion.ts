// All layers use the same timeline, including a reversal halfway through a slide.
export function basketMotion(catalog: HTMLElement) {
  const parent = catalog.parentElement!;
  const sheet = parent.querySelector<HTMLElement>(":scope > .catalog-basket-preview")!;
  const tracks: { animation: Animation; frame: (progress: number) => Keyframe }[] = [];
  function add(node: Element | null, frame: (progress: number) => Keyframe) {
    if (!node) return;
    const animation = node.animate([frame(0), frame(1)], { fill: "both", duration: 1000 });
    animation.pause();
    tracks.push({ animation, frame });
  }
  const travel = (amount: number) => `translate3d(0, calc(var(--basket-park) * ${amount}), 0)`;
  // Keep the content in normal flow so sticky elements retain the user's
  // scroll position. Fixed controls are siblings and travel on the same clock.
  const lift = (p: number) => `0 calc(var(--basket-page-lift) * ${-p})`;
  add(sheet, p => ({ transform: travel(1 - p) }));
  add(catalog.querySelector(":scope > .catalog-surface"), p => ({ translate: lift(p) }));
  add(catalog.querySelector(":scope > .pantry-nav"), p => ({ translate: lift(p) }));
  add(parent.querySelector(":scope > .catalog-basket-backdrop"), p => ({
    transform: travel(1 - p), opacity: p,
  }));
  add(catalog.querySelector(":scope > .feed-dock, :scope > .dish-purchase"), p => ({
    translate: lift(p),
    opacity: Math.max(0, 1 - p / .16),
  }));
  const close = sheet.querySelector(".catalog-basket-close");
  add(close, p => ({ transform: travel(p - 1), opacity: Math.min(1, p / .16) }));
  add(close?.querySelector("svg") ?? null, p => ({ transform: `rotate(${80 * Math.max(0, 1 - p / .32)}deg)` }));

  const clock = tracks[0].animation;
  let from = 0;
  let to = 1;
  function progress() {
    return from + (to - from) * (clock.effect!.getComputedTiming().progress ?? 0);
  }
  function prepare(start: number, end: number, duration: number, easing: string) {
    clock.onfinish = null;
    from = start;
    to = end;
    // Include the icon handoff in both directions, even when resuming a drag.
    const stops = [.16, .32].filter(p => p > Math.min(start, end) && p < Math.max(start, end));
    if (end < start) stops.reverse();
    for (const { animation, frame } of tracks) {
      animation.pause();
      const effect = animation.effect as KeyframeEffect;
      effect.setKeyframes([start, ...stops, end].map(p => ({
        ...frame(p), offset: (p - start) / (end - start),
      })));
      effect.updateTiming({ duration, easing });
      animation.currentTime = 0;
    }
  }
  prepare(0, 1, 1000, "linear");
  return {
    progress,
    seek(value: number) {
      if (from !== 0 || to !== 1 || clock.playState !== "paused" || clock.onfinish) {
        prepare(0, 1, 1000, "linear");
      }
      for (const { animation } of tracks) animation.currentTime = value * 1000;
    },
    play(expand: boolean, finish: () => void) {
      const start = progress();
      const end = expand ? 1 : 0;
      const distance = Math.abs(end - start);
      if (distance < .001) return finish();
      prepare(start, end, (expand ? 360 : 335) * Math.sqrt(distance),
        expand ? "cubic-bezier(.26,.16,.28,1)" : "cubic-bezier(.32,.08,.28,1)");
      clock.onfinish = finish;
      const time = performance.now();
      for (const { animation } of tracks) {
        animation.play();
        animation.startTime = time;
      }
    },
    dispose() {
      clock.onfinish = null;
      for (const { animation } of tracks) animation.cancel();
    },
  };
}
