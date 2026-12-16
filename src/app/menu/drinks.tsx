import { DrinkImage } from "./drink-image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useContext, useState } from "react";
import { Plus } from "lucide-react";
import { categories, type Drink } from "@/shared/base-menu";
import { CatalogPreviewContext } from "../components/catalog-preview-context";
import { addConfiguredLine, configuredLineKey } from "../payment/cart";
import { drinkLine, drinkName } from "../payment/sides";
import { useBasketContents } from "../payment/basket-bar";

export function Drinks({ entries }: { entries: Drink[] }) {
  const german = useLocale().startsWith("de");
  const format = useFormatter();
  const t = useTranslations("Application.menu");
  const preview = useContext(CatalogPreviewContext);
  const { configured } = useBasketContents();
  const [failed, setFailed] = useState("");
  return <section className="drink-list">
    {(["soft", "water", "beer"] as const).map(category => {
      const group = entries.filter(drink => drink.category === category);
      if (!group.length) return null;
      return <div key={category}>
        <h2>{categories[category][german ? 1 : 0]}</h2>
        {group.map(drink => {
          const line = drinkLine(drink, german, 1);
          const quantity = configured.find(entry => entry.id === drink.id)?.quantity;
          return <div key={drink.id} className="menu-drink">
            <DrinkImage drink={drink} />
            <div><strong>{drinkName(drink, german)}</strong>
              <small>{[drink.size, format.number(drink.price / 100, { style: "currency", currency: "EUR" })].filter(Boolean).join(" · ")}</small>
            </div>
            <button type="button" aria-label={t("addDish", { name: line.name + " " + drink.size })} onClick={event => {
              try {
                const origin = event.currentTarget.getBoundingClientRect();
                if (addConfiguredLine(line) !== "saved") return setFailed(drink.id);
                setFailed("");
                preview?.confirmAddition(configuredLineKey(line), origin);
              } catch { setFailed(drink.id); }
            }}>{quantity && <b>{quantity}</b>}<Plus size={19}/></button>
            {failed === drink.id && <small role="alert">{german ? "Bitte prüfe deinen Warenkorb." : "Check the quantities in your basket."}</small>}
          </div>;
        })}
      </div>;
    })}
  </section>;
}
