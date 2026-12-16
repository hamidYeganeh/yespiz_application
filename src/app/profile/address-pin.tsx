"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";
import { viennaBounds } from "../orders/[orderId]/vienna-route";
import { kitchenFor, type Point } from "./delivery-area";
import "./address-pin.css";

export function AddressPin({ point, onChange }: { point?: Point; onChange: (point: Point) => void }) {
  const german = useLocale().startsWith("de");
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const selected = kitchenFor(point);
  const initial = useEffectEvent(() => point);
  const choose = useEffectEvent(({ lat, lng }: Point) => onChange({ lat, lng }));
  useEffect(() => {
    let disposed = false;
    let clean: (() => void) | undefined;
    import("leaflet").then(L => {
      if (disposed || !host.current) return;
      const bounds = L.latLngBounds(viennaBounds);
      const start = initial();
      const map = L.map(host.current, {
        maxBounds: bounds, maxBoundsViscosity: 1, minZoom: 14, maxZoom: 18,
        attributionControl: false, scrollWheelZoom: false,
      }).setView(start ?? bounds.getCenter(), start ? 16 : 15);
      const dark = document.documentElement.classList.contains("dark");
      L.imageOverlay(dark ? "/orders/vienna-dark.webp" : "/orders/vienna-light.webp", bounds).addTo(map);
      for (const [name, lat, lng] of [["Innere Stadt", 48.2115, 16.371], ["Leopoldstadt", 48.217, 16.381],
        ["Schwedenplatz", 48.2111, 16.3792], ["Stephansdom", 48.20836, 16.37395]] as const) {
        L.marker([lat, lng], { interactive: false, keyboard: false,
          icon: L.divIcon({ className: "pin-district", html: name, iconSize: [100, 18] }) }).addTo(map);
      }
      const marker = L.marker(start ?? bounds.getCenter(), {
        draggable: true, icon: L.divIcon({ className: "pin-marker", iconSize: [26, 26], iconAnchor: [13, 27] }),
      });
      if (start) marker.addTo(map);
      function place(position: Point) {
        const latlng = L.latLng(Math.min(bounds.getNorth(), Math.max(bounds.getSouth(), position.lat)),
          Math.min(bounds.getEast(), Math.max(bounds.getWest(), position.lng)));
        marker.setLatLng(latlng).addTo(map);
        choose(latlng);
      }
      marker.on("dragend", () => place(marker.getLatLng()));
      map.on("click", event => place(event.latlng));
      map.on("keypress", event => { if (event.originalEvent.key === "Enter") place(map.getCenter()); });
      const resize = new ResizeObserver(() => map.invalidateSize({ pan: false }));
      resize.observe(host.current);
      clean = () => { resize.disconnect(); map.remove(); };
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; clean?.(); };
  }, [attempt]);
  return <div className="delivery-pin">
    <div className="pin-status" aria-live="polite">
      <MapPin size={16} aria-hidden />
      {selected ? (german ? "Demo-Filiale" : "Demo kitchen") + " · " + selected.name
        : german ? "Eingang auf der Karte markieren" : "Tap your entrance on the map"}
    </div>
    <div className="pin-frame" onPointerDown={event => event.stopPropagation()}>
      <div ref={host} className="pin-map" role="region" aria-label={german ? "Lieferort in Wien" : "Delivery point in Vienna"} />
      <small>Wien · © OpenStreetMap contributors</small>
    </div>
    {failed && <button type="button" onClick={() => {setFailed(false);retry(i => i + 1);}}>
      {german ? "Karte erneut laden" : "Retry loading map"}
    </button>}
  </div>;
}
