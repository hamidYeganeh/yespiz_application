"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { House, LocateFixed, Pizza, Route } from "lucide-react";
import { useTranslations } from "next-intl";
import type { LatLngTuple, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { PageTransitionShared } from "../../components/page-transition";
import { viennaBounds, viennaRoute } from "./vienna-route";
import { demoPoint, kitchenFor, type Point } from "../../profile/delivery-area";

const labels: [number, number, string, number][] = [
  [48.21565, 16.37393, "Donaukanal", -66],
  [48.21712, 16.3768, "Karmelitermarkt", 0],
  [48.21345, 16.38145, "Leopoldstadt", 0],
  [48.2115, 16.371, "Innere Stadt", 0],
  [48.20836, 16.37395, "Stephansdom", 0],
  [48.2111, 16.3792, "Schwedenplatz", 0],
  [48.2071, 16.3808, "Stadtpark", 0],
  [48.2196, 16.38085, "Taborstraße", 78],
  [48.2151, 16.3689, "Schottenring", 33],
  [48.2111, 16.3652, "Freyung", 0],
  [48.21672, 16.38544, "Nestroyplatz", 0],
];

// The bundled road geometry covers the sample address only. Elsewhere show
// the simulated trip between the two pins, without requesting external routing.
function demoRoute(destination?: Point, kitchenId?: string): LatLngTuple[] {
  const kitchen = kitchenFor(destination, kitchenId);
  if (!destination || !kitchen) return viennaRoute;
  const end: LatLngTuple = [destination.lat, destination.lng];
  if (kitchen.id === "demo-1010" && destination.lat === demoPoint.lat && destination.lng === demoPoint.lng) return [...viennaRoute, end];
  return [[kitchen.lat, kitchen.lng], end];
}

export function DeliveryMap({ openDriver, progress, destination, kitchenId }: {
  openDriver?: () => void; progress: number; destination?: Point; kitchenId?: string;
}) {
  const t = useTranslations("Application.order");
  const container = useRef<HTMLDivElement>(null);
  const [pins, setPins] = useState<HTMLElement[]>([]);
  const [focused, setFocused] = useState(false);
  const toggle = useRef<() => void>(null);
  const paint = useRef<(fraction: number) => void>(null);
  const position = useRef(progress);
  useEffect(() => { position.current = progress; paint.current?.(progress); }, [progress]);

  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const route = demoRoute(destination, kitchenId);
    let disposed = false;
    let observer: ResizeObserver;
    let theme: MutationObserver;
    let map: LeafletMap;
    async function mount(element: HTMLDivElement) {
      const L = await import("leaflet");
      if (disposed) return;
      const bounds = L.latLngBounds(viennaBounds);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      map = L.map(element, {
        zoomControl: false, zoomSnap: .1, maxZoom: 17, maxBounds: bounds,
        maxBoundsViscosity: 1, scrollWheelZoom: false, attributionControl: false,
      });
      const art = () => document.documentElement.classList.contains("dark")
        ? "/orders/vienna-dark.webp" : "/orders/vienna-light.webp";
      const base = L.imageOverlay(art(), bounds).addTo(map);
      theme = new MutationObserver(() => base.setUrl(art()));
      theme.observe(document.documentElement, { attributeFilter: ["class"] });

      let following = false;
      function overview(animate: boolean) {
        following = false;
        setFocused(false);
        map.fitBounds(route, {
          paddingTopLeft: [47, 106], paddingBottomRight: [47, 94],
          animate: animate && !reduced.matches, maxZoom: 16.4,
        });
      }
      function resize() {
        map.invalidateSize({ pan: false });
        map.setMinZoom(map.getBoundsZoom(bounds, true) + .1);
        if (!following) overview(false);
      }
      overview(false);
      observer = new ResizeObserver(resize);
      observer.observe(element);

      for (const [lat, lng, name, angle] of labels) {
        const label = document.createElement("span");
        label.textContent = name;
        label.style.rotate = angle + "deg";
        L.marker([lat,lng], {
          keyboard: false, interactive: false, zIndexOffset: -2000,
          icon: L.divIcon({ className: "vienna-label", html: label, iconSize: [0,0] }),
        }).addTo(map);
      }

      const path = { interactive: false, smoothFactor: .4 };
      L.polyline(route, { ...path, color: "var(--route-outline)", weight: 9 }).addTo(map);
      L.polyline(route, { ...path, color: "var(--route-passed)", weight: 4, dashArray: "3 7" }).addTo(map);
      const remaining = L.polyline([], { ...path, className: "route-ahead", color: "var(--route)", weight: 5.5 }).addTo(map);
      const flow = L.polyline([], { ...path, className: "route-flow", color: "#fff", opacity: .8, weight: 3, dashArray: "3 72" }).addTo(map);
      const hosts = Array.from({ length: 3 }, () => document.createElement("div"));
      function pin(index: number, at: LatLngTuple) {
        return L.marker(at, {
          keyboard: false, zIndexOffset: index * 1000,
          icon: L.divIcon({ html: hosts[index], className: index === 2 ? "geo-pin geo-courier" : "geo-pin", iconSize: [0,0] }),
        }).addTo(map);
      }
      pin(0, route[0]!);
      pin(1, route.at(-1)!);
      const driver = pin(2, route[0]!);
      const distances = [0];
      for (let i = 1; i < route.length; i++) {
        distances.push(distances[i - 1]! + L.latLng(route[i - 1]!).distanceTo(route[i]!));
      }
      // Interpolate by metres, so tightly sampled turns do not slow the courier down.
      paint.current = fraction => {
        const distance = distances.at(-1)! * fraction;
        const i = Math.max(1, distances.findIndex(d => d >= distance));
        const segment = distances[i]! - distances[i - 1]!;
        const ratio = segment ? (distance - distances[i - 1]!) / segment : 0;
        const a = route[i - 1]!, b = route[i]!;
        const point: LatLngTuple = [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio];
        const section = [point, ...route.slice(i)];
        remaining.setLatLngs(section);
        flow.setLatLngs(section);
        driver.setLatLng(point);
        if (following && !map.getBounds().pad(-.28).contains(point)) {
          map.panTo(point, { animate: !reduced.matches, duration: .55 });
        }
      };
      paint.current(position.current);
      toggle.current = () => {
        if (following) return overview(true);
        following = true;
        setFocused(true);
        map.setView(driver.getLatLng(), 16.8, { animate: !reduced.matches });
      };
      map.on("dragstart", () => { following = false; setFocused(false); });
      setPins(hosts);
    }
    void mount(node);
    return () => {
      disposed = true;
      observer?.disconnect();
      theme?.disconnect();
      map?.remove();
      toggle.current = paint.current = null;
    };
  }, [destination, kitchenId]);

  return <div className="delivery-map">
    <div ref={container} className="geo-map" aria-label={t("tracking")} />
    {pins[0] && createPortal(<span className="map-point map-origin"><Pizza size={20} /></span>, pins[0])}
    {pins[1] && createPortal(<span className="map-point map-destination"><House size={20} /></span>, pins[1])}
    {pins[2] && openDriver && createPortal(
      <button className="map-driver" onClick={openDriver} aria-label={t("profile")}>
        <PageTransitionShared name="courier-pin-avatar" className="courier-avatar">
          <Image src="/orders/driver.webp" alt="" width={42} height={42} />
        </PageTransitionShared>
      </button>, pins[2])}
    <span className="map-caption">{t("demoRoute")}</span>
    <a className="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
    <button className="map-focus" aria-label={t(focused ? "overview" : openDriver ? "focus" : "pickup")}
      onClick={() => toggle.current?.()}>
      {focused ? <Route size={21} /> : <LocateFixed size={23} />}
    </button>
  </div>;
}
