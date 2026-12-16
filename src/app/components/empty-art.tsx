import { useId } from "react";

// The original WebPs have different amounts of padding and a faint rectangular
// matte. Frame each illustration and clear low alpha without recoloring the art.
const frames = {
  favorites: "22 25 276 220",
  basket: "55 12 280 232",
  address: "52 0 280 220",
  search: "32 16 276 228",
};

export function EmptyArt({ name }: { name: keyof typeof frames }) {
  const filter = useId();
  return <svg className="empty-art" viewBox={frames[name]} aria-hidden="true" focusable="false">
    <defs>
      <filter id={filter}>
        <feComponentTransfer>
          <feFuncA type="linear" slope="1.2" intercept="-0.2" />
        </feComponentTransfer>
      </filter>
    </defs>
    <image href={`/empty/${name}.webp`} width={360} height={name === "address" ? 216 : 240}
      filter={`url(#${filter})`} />
  </svg>;
}
