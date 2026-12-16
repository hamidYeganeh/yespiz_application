import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { resumeDemoMember } from "@/lib/app-entry";
import { signInReturn } from "@/lib/sign-in-return";

// The standalone build serves its entire catalog locally. Connected builds
// can additionally wait for their own readiness endpoint to return a 2xx.
const readinessUrl = process.env.NEXT_PUBLIC_YESPIZ_READY_URL;

export function useLaunchReady(skip: boolean) {
  const router = useRouter();
  const [ready, setReady] = useState(skip);
  useEffect(() => {
    if (skip) return;
    let disposed = false;
    let frame = 0;
    let retry = 0;
    let controller: AbortController | undefined;
    const launch = document.querySelector<HTMLElement>(".app-launch");
    const logo = launch?.querySelector<HTMLImageElement>("img.intro-mark");
    let writing: Animation | undefined;
    async function writeLogo() {
      const ink = launch?.querySelector<HTMLElement>(".launch-writing");
      if (!launch || !ink || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const frames = new Image();
      frames.src = "/brand/yespiz-loading.webp";
      await frames.decode();
      if (disposed) return;
      writing = ink.animate([{ maskPosition: "center top" }, { maskPosition: "center bottom" }],
        { duration: 1240, easing: "steps(39)", fill: "forwards" });
      await writing.finished;
    }
    // Load in parallel with the one-shot logo motion. A missing sprite falls
    // back to the static wordmark and must never prevent access to the app.
    const motion = writeLogo().finally(async () => {
      if (!launch || disposed) return;
      launch.dataset.written = "";
      // Wait for the lift and the glow, never the looping spinner.
      const reveal = launch.getAnimations({ subtree: true }).filter(animation =>
        animation instanceof CSSAnimation && ["intro-lift", "intro-bloom"].includes(animation.animationName));
      await Promise.allSettled(reveal.map(animation => animation.finished));
    });
    const assets = Promise.allSettled([document.fonts.ready, logo?.decode(), motion]);

    async function check() {
      if (readinessUrl) {
        controller = new AbortController();
        const timeout = window.setTimeout(() => controller?.abort(), 8000);
        const response = await fetch(readinessUrl, { cache: "no-store", signal: controller.signal })
          .catch(() => null);
        window.clearTimeout(timeout);
        if (disposed) return;
        if (!response?.ok) {
          retry = window.setTimeout(check, 2500);
          return;
        }
      }
      await assets;
      if (!disposed) frame = requestAnimationFrame(() => {
        if (resumeDemoMember()) router.replace(signInReturn() || "/");
        else setReady(true);
      });
    }
    void check();
    return () => {
      disposed = true;
      controller?.abort();
      writing?.cancel();
      if (launch) delete launch.dataset.written;
      window.clearTimeout(retry);
      cancelAnimationFrame(frame);
    };
  }, [skip, router]);
  return ready;
}
