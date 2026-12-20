import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { ingredientLabels, type Ingredient, type MenuItem } from "@/shared/base-menu";
import { adjustable, defaultRule, defaults, type Rule } from "@/shared/recipe-rules";
import { saveRules, useRecipes } from "@/shared/use-recipes";

export function RecipeEditor({ item }: { item: MenuItem }) {
  const { recipes, status } = useRecipes();
  const saved = recipes[item.id];
  const [draft, setDraft] = useState<{ rules: Rule[]; previous: Rule[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [prices, setPrices] = useState<Partial<Record<Ingredient, string>>>({});
  const rules = draft?.rules ?? saved;
  const available = (Object.keys(ingredientLabels) as Ingredient[]).filter(key =>
    key !== "pizzaDough" && !rules.some(rule => rule.key === key));
  const [addition, choose] = useState<Ingredient | "">("");
  function edit(next: Rule[]) {
    setDraft({ rules: next, previous: draft?.previous ?? saved });
    setMessage("");
  }
  function update(key: Ingredient, patch: Partial<Rule>) {
    edit(rules.map(rule => rule.key === key ? { ...rule, ...patch } : rule));
  }
  async function save() {
    if (!draft) return;
    setBusy(true);
    try {
      await saveRules(item.id, rules, draft.previous);
      setMessage(status === "local" ? "Saved on this device." : "Saved for the app and website.");
      setDraft(null);
      setPrices({});
    } catch (error) {
      setMessage(error instanceof Error && error.message === "conflict"
        ? "Another edit was saved. Discard your draft to load the latest settings."
        : "Could not save. Check the service and portion prices.");
    } finally { setBusy(false); }
  }
  return <fieldset className="recipe-editor" disabled={busy || status === "loading"}>
    <h3>Pizza customization</h3>
    <p>Enable only the changes customers can make. Set extra portions to 0 to disable the plus button. Leave all options off for a fixed ingredient.</p>
    {rules.map(rule => {
      const { key } = rule;
      const name = ingredientLabels[key][0];
      const included = item.ingredients.includes(key);
      return <fieldset className="recipe-rule" key={key} aria-label={name}>
        <div><strong>{name}</strong><small>{included ? adjustable(rule) ? "Included" : "Fixed" : "Optional"}</small>
          {!included && <button type="button" aria-label={"Delete option " + name}
            onClick={() => edit(rules.filter(row => row.key !== key))}><Trash2 size={16}/></button>}
        </div>
        {key !== "pizzaDough" && <>
          {included && <div>{(["remove","less"] as const).map(field =>
            <label key={field}><input type="checkbox" checked={rule[field]}
              onChange={event => update(key, { [field]: event.target.checked })}/>
              {field === "remove" ? "Remove" : "Half portion"}</label>)}</div>}
          <div>
            <label>Max extra portions<select value={rule.max} onChange={e => {
              const max = Number(e.target.value);
              if (!max && !Number.isInteger(rule.cents)) {
                setPrices({ ...prices, [key]: undefined });
                update(key, { max, cents: 0 });
              } else update(key, { max });
            }}>
              {(included ? [0,1,2,3] : [1,2,3]).map(n => <option key={n}>{n}</option>)}
            </select></label>
            {!!rule.max && <label>EUR per portion<input inputMode="decimal" aria-invalid={!Number.isInteger(rule.cents)}
              value={prices[key] ?? (rule.cents / 100).toFixed(2)}
              onChange={e => {
                const value = e.target.value.replace(",", ".");
                setPrices({ ...prices, [key]: value });
                update(key, { cents: /^\d{1,2}(\.\d{0,2})?$/.test(value) ? Math.round(Number(value) * 100) : NaN });
              }}/></label>}
          </div>
        </>}
      </fieldset>;
    })}
    {!!available.length && <div className="recipe-add">
      <select aria-label="Optional ingredient" value={addition} onChange={event => choose(event.target.value as Ingredient)}>
        <option value="">Choose an extra…</option>
        {available.map(key => <option key={key} value={key}>{ingredientLabels[key][0]}</option>)}
      </select>
      <button type="button" disabled={!addition} onClick={() => {
        if (addition) {
          edit([...rules, defaultRule(addition, false)]);
          setPrices({ ...prices, [addition]: undefined });
        }
        choose("");
      }}><Plus size={16}/>Add</button>
    </div>}
    <div className="recipe-save">
      <button type="button" onClick={() => {setMessage(""); setDraft(null); setPrices({}); choose("");}} disabled={!draft}>Discard</button>
      <button type="button" onClick={() => {edit(defaults(item)); setPrices({}); choose("");}}>Defaults</button>
      <button type="button" onClick={save} disabled={!draft || status === "offline"}><Check size={16}/> Save rules</button>
    </div>
    <small role="status">{status === "offline" ? "Recipe service offline. Check the connection to save." : message}</small>
  </fieldset>;
}
