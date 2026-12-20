"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ChevronRight, Copy, Download, Search, Check } from "lucide-react";
import { Button, Input } from "@heroui/react";
import { BottomSheet } from "@/components/ui/xevrion-stacked-drawer";
import { categories, recipe } from "@/shared/base-menu";
import { savePrice, useCatalog } from "@/shared/use-catalog";
import { RecipeEditor } from "./recipe-editor";
import { prompts, promptBook, type Product } from "./prompts";
import "./admin.css";

function description(product: Product) {
  if ("ingredients" in product) return recipe(product);
  return [product.size, product.alcoholFree && "Alcohol-free"].filter(Boolean).join(" · ");
}

function euros(item: Product) {
  return ("ingredients" in item ? item.price : item.price / 100).toFixed(2);
}

function download(filename: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function Editor({ item, changed }: { item: Product; changed: boolean }) {
  const [value, setValue] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [view, setView] = useState(0);
  const [copied, setCopied] = useState(false);
  const views = prompts(item, description(item));
  const prompt = views[view];
  const [manual, setManual] = useState(false);
  function update(reset: boolean) {
    const input = (value ?? euros(item)).trim().replace(",", ".");
    if (!reset && (!/^\d{1,3}(\.\d{1,2})?$/.test(input) || Number(input) <= 0))
      return setStatus("Enter a price from €0.01 to €999.99.");
    try {
      savePrice(item.id, reset ? null : Math.round(Number(input) * 100));
      setValue(null);
      setStatus(reset ? "Demo price restored." : "Price saved on this device.");
    } catch { setStatus("Could not save this price. Check browser storage."); }
  }
  return <div className="product-editor">
    <p>{[categories[item.category][0], description(item)].filter(Boolean).join(" · ")}</p>
    <form onSubmit={event => {event.preventDefault(); update(false);}}>
      <label>Price in EUR<Input aria-label="Price in EUR" inputMode="decimal" value={value ?? euros(item)}
        onChange={event => {setValue(event.target.value); setStatus("");}} /></label>
      <Button type="submit">Save price</Button>
    </form>
    <div className="price-status"><small role="status">{status}</small>
      {changed && <button onClick={() => update(true)}>Reset price</button>}
    </div>
    {"ingredients" in item && <RecipeEditor item={item} />}
    <h3>Product photography</h3>
    <select value={view} aria-label="Photo placement" onChange={e => {setView(Number(e.target.value));setCopied(false);setManual(false);}}>
      {views.map((v, i) => <option value={i} key={v.file}>{v.label}</option>)}
    </select>
    <a className="admin-photo" href={`/menu/products/${prompt.file}`} download={prompt.file}>
      <Image key={prompt.file} src={`/menu/products/${prompt.file}`} alt={item.name} width={480} height={240} />
      <small><Download size={15} />{prompt.file}</small>
    </a>
    <textarea aria-label="Image prompt" readOnly value={prompt.text} rows={6} onFocus={event => event.target.select()} />
    <Button fullWidth variant="secondary" onPress={async () => {
      try { await navigator.clipboard.writeText(prompt.text); setCopied(true); }
      catch { setManual(true); }
    }}>{copied ? <Check size={17}/> : <Copy size={17}/>}{copied ? "Copied" : "Copy prompt"}</Button>
    {manual && <small>Select the prompt above and copy it manually.</small>}
  </div>;
}

export default function ProductAdmin() {
  const { menu, drinks, prices } = useCatalog();
  const all = [...menu, ...drinks];
  const [query, search] = useState("");
  const [group, filter] = useState("");
  const [selected, select] = useState("");
  const item = all.find(entry => entry.id === selected);
  const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const matches = all.filter(entry => (!group || entry.category === group)
    && normalize([entry.name, description(entry), categories[entry.category][0]].join(" ")).includes(normalize(query.trim())));
  return <main className="product-admin">
    <header>
      <div><small>YESPIZ / DEMO ADMIN</small><h1>Products</h1></div>
      <Link href="/menu/">View menu <ArrowUpRight size={17}/></Link>
    </header>
    <p>{menu.length} pizzas · {new Set(drinks.map(d => d.name)).size} drinks · {all.length} prices</p>
    <div className="admin-tools">
      <label><Search size={18}/><input aria-label="Search products" type="search" placeholder="Product or ingredient" value={query} onChange={e => search(e.target.value)}/></label>
      <select aria-label="Filter by category" value={group} onChange={e => filter(e.target.value)}>
        <option value="">All categories</option>
        {Object.entries(categories).map(([id, names]) => <option key={id} value={id}>{names[0]}</option>)}
      </select>
    </div>
    <div className="admin-actions">
      <button onClick={() => download("YESPIZ-prompts.md", promptBook(all, description))}><Download size={16}/> All prompts</button>
      <button onClick={() => download("YESPIZ-prices.csv", "\uFEFF" + [
        ["ID","Product","Category","Details","EUR"],
        ...all.map(entry => [entry.id, entry.name, categories[entry.category][0], description(entry), euros(entry)]),
      ].map(row => row.map(cell => '"' + cell.replaceAll('"','""') + '"').join(",")).join("\r\n"))}><Download size={16}/> Price list</button>
    </div>
    <p className="admin-hint">Demo prices · Changes apply only in this browser.</p>
    {!matches.length && <p role="status">No matching products.</p>}
    {Object.entries(categories).map(([id, names]) => {
      const products = matches.filter(entry => entry.category === id);
      return products.length ? <section key={id}><h2>{names[0]} <small>{products.length}</small></h2>
        <div>{products.map(entry => <button key={entry.id} className="admin-row" onClick={() => select(entry.id)} aria-haspopup="dialog">
          <Image src={entry.image} width={48} height={48} alt="" />
          <div><strong>{entry.name}</strong><small>{description(entry) || names[0]}</small></div>
          <b data-edited={!!prices[entry.id]}>€{euros(entry)}</b><ChevronRight size={16}/>
        </button>)}</div>
      </section> : null;
    })}
    {item && <BottomSheet title={item.name} fitContent closeLabel="Close" onClose={() => select("")}>
      {() => <Editor item={item} changed={!!prices[item.id]} />}
    </BottomSheet>}
  </main>;
}
