import { categories, ingredientLabels, menu, recipe, type MenuItem } from "./base-menu";

type Key = MenuItem["key"];
type ProductLabels = Record<Key | `${Key}Short` | `${Key}Description` | `${Key}Intro` | keyof typeof ingredientLabels, string>;

const intros: Record<Key, [string, string]> = {
  margherita: ["Fresh basil cuts through creamy mozzarella, with a bright tomato base underneath.", "Frisches Basilikum und fruchtige Tomatensauce passen perfekt zum milden Mozzarella."],
  marinara: ["Garlic, oregano and olive oil bring out the tomatoes in this classic pizza without cheese.", "Knoblauch, Oregano und Olivenöl bringen die Tomaten auf diesem Klassiker ohne Käse zur Geltung."],
  funghi: ["Fresh mushrooms give the melted mozzarella a rich, earthy flavour.", "Frische Champignons verleihen dem geschmolzenen Mozzarella eine feinwürzige Note."],
  caprese: ["Juicy cherry tomatoes and fresh basil give this mozzarella pizza a light, summery taste.", "Saftige Kirschtomaten und frisches Basilikum geben dieser Pizza eine sommerliche Note."],
  vegetariana: ["Seasonal vegetables take the lead over a layer of mozzarella and tomato sauce.", "Auf Mozzarella und Tomatensauce kommt das Gemüse der Saison besonders gut zur Geltung."],
  spinaci: ["Tangy sheep’s milk cheese adds a salty bite to tender spinach and mild mozzarella.", "Würziger Schafskäse ergänzt den zarten Spinat und den milden Mozzarella."],
  carciofini: ["Tender artichokes meet sweet cherry tomatoes and tangy sheep’s milk cheese.", "Zarte Artischocken treffen auf süße Kirschtomaten und würzigen Schafskäse."],
  rucola: ["Peppery arugula and nutty Grana balance the sweetness of cherry tomatoes.", "Pfeffriger Rucola und nussiger Grana gleichen die Süße der Kirschtomaten aus."],
  bufalina: ["Creamy buffalo mozzarella softens the peppery bite of arugula on a tomato base.", "Cremiger Büffelmozzarella mildert die feine Schärfe des Rucolas auf Tomatensauce."],
  piccante: ["Calabrian salami brings a lingering heat to the melted mozzarella.", "Kalabrische Salami gibt dem geschmolzenen Mozzarella eine anhaltende Schärfe."],
  diavolo: ["Hot chilies and Calabrian salami give every slice a double kick of heat.", "Scharfe Chilischoten und kalabrische Salami sorgen für doppelte Schärfe."],
  formaggi: ["Four cheeses melt together on a rich, creamy white pizza without tomato sauce.", "Vier Käsesorten verschmelzen auf dieser cremigen Pizza Bianca ohne Tomatensauce."],
  mortadellaPistachio: ["Silky mortadella and creamy ricotta meet crunchy pistachios on a white pizza without tomato sauce.", "Zarte Mortadella, cremiger Ricotta und knackige Pistazien auf einer Pizza Bianca ohne Tomatensauce."],
  burrataParma: ["Soft burrata, salty Parma ham and fragrant pesto top this white pizza.", "Cremige Burrata, würziger Parmaschinken und duftendes Pesto verfeinern diese Pizza Bianca."],
  pollo: ["Sweetcorn and bell peppers add sweetness to grilled chicken and buffalo mozzarella.", "Mais und Paprika geben der gegrillten Hühnerbrust mit Büffelmozzarella eine süßliche Note."],
  salamiPizza: ["Thin slices of Neapolitan salami bring a savoury edge to a classic tomato and mozzarella base.", "Neapolitanische Salami gibt dem Klassiker mit Tomatensauce und Mozzarella eine herzhafte Note."],
  cardinale: ["Mild cooked ham and melted mozzarella make a simple, savoury pairing.", "Milder Kochschinken und geschmolzener Mozzarella ergeben eine feinwürzige Kombination."],
  provinciale: ["Sweetcorn balances the smoky speck and a touch of chili heat.", "Süßer Mais rundet den rauchigen Speck und die Schärfe der Chili ab."],
  capricciosa: ["Artichokes and olives add a tangy bite to the ham and mushrooms.", "Artischocken und Oliven ergänzen Schinken und Champignons mit einer würzigen Note."],
  roma: ["Three cuts in one slice, from mild ham to smoky speck and savoury salami.", "Dreierlei Belag auf einem Stück, von mildem Schinken über rauchigen Speck bis zur würzigen Salami."],
  tirolese: ["Bold Gorgonzola melts into the mushrooms and pairs with smoky speck.", "Kräftiger Gorgonzola schmilzt über den Champignons und passt zum rauchigen Speck."],
  parma: ["Parma ham and Parmesan bring a savoury contrast to peppery arugula.", "Parmaschinken und Parmesan treffen auf die feine Schärfe des Rucolas."],
  calzone: ["Folded pizza dough wraps a warm filling of ham, mushrooms and melted mozzarella.", "Die gefaltete Pizzatasche ist mit Schinken, Champignons und geschmolzenem Mozzarella gefüllt."],
  tonno: ["Onions and briny olives bring out the savoury flavour of tuna.", "Zwiebeln und salzige Oliven unterstreichen den Geschmack des Thunfischs."],
  taormina: ["Anchovies, capers and olives give this cheese-free tomato pizza a salty Mediterranean bite.", "Sardellen, Kapern und Oliven geben dieser Tomatenpizza ohne Käse eine mediterrane Würze."],
  frutti: ["A touch of garlic brings out the flavour of mixed seafood over tomato and mozzarella.", "Ein Hauch Knoblauch unterstreicht den Geschmack der Meeresfrüchte auf Tomatensauce und Mozzarella."],
  nutellaBanana: ["Soft banana and crunchy nuts top a sweet layer of Nutella on pizza dough.", "Weiche Banane und knackige Nüsse auf einer süßen Schicht Nutella und Pizzateig."],
};

export function menuMessages<T extends { menu: object; browse: object }>(application: T, de: boolean) {
  const language = de ? 1 : 0;
  const labels = Object.fromEntries([
    ...Object.entries(ingredientLabels).map(([id, names]) => [id, names[language]]),
    ...menu.flatMap(item => [
      [item.key, item.name],
      [item.key + "Intro", intros[item.key][language]],
      [item.key + "Short", item.key === "marinara" || item.key === "taormina"
        ? [de ? "Ohne Käse" : "No cheese", ...item.ingredients.slice(0, 2).map(key => ingredientLabels[key][language])].join(" · ")
        : item.ingredients.slice(0, 3).map(key => ingredientLabels[key][language]).join(" · ")],
      [item.key + "Description", recipe(item, de)],
    ]),
  ]) as ProductLabels;
  const groups = Object.fromEntries(Object.entries(categories).map(([key, names]) =>
    [key, names[language]])) as Record<keyof typeof categories, string>;
  return {
    ...application,
    menu: { ...application.menu, ...labels },
    browse: { ...application.browse, ...groups, cuisines: de ? "Kategorien" : "Categories" },
  };
}
