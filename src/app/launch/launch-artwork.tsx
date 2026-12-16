import { BrandLogo } from "../components/brand-logo";
import "./launch-screen.css";

export function LaunchArtwork({ animate = false }: { animate?: boolean }) {
  return <main className="intro-stage app-launch" aria-busy="true" aria-label="Yespiz">
    <BrandLogo className="intro-mark" />
    {animate && <span className="intro-mark launch-writing" aria-hidden="true" />}
    <span className="launch-wheel" role="status" aria-label="Loading" />
  </main>;
}
