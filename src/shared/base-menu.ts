// YESPIZ-Menu.pdf supplies the recipes and sizes. Prices and ratings are demo data.
export const categories = {
  garden: ["Classics & vegetables", "Klassisch & Gemüse"],
  hot: ["Spicy pizzas", "Scharfe Pizzen"],
  white: ["White pizzas", "Weiße Pizzen"],
  meat: ["Chicken & meat", "Huhn & Fleisch"],
  seafood: ["Seafood", "Meeresfrüchte"],
  dessert: ["Dessert", "Dessert"],
  soft: ["Soft drinks", "Erfrischungsgetränke"],
  water: ["Water", "Wasser"],
  beer: ["Beer", "Bier"],
} as const;

export const ingredientLabels = {
  tomatoSauce: ["Tomato sauce", "Tomatensauce"],
  mozzarella: ["Mozzarella", "Mozzarella"],
  freshBasil: ["Fresh basil", "Frisches Basilikum"],
  garlic: ["Garlic", "Knoblauch"],
  oregano: ["Oregano", "Oregano"],
  oil: ["Olive oil", "Olivenöl"],
  mushrooms: ["Mushrooms", "Champignons"],
  freshMushrooms: ["Fresh mushrooms", "Frische Champignons"],
  cherry: ["Cherry tomatoes", "Kirschtomaten"],
  vegetables: ["Seasonal vegetables", "Saisongemüse"],
  spinach: ["Spinach", "Spinat"],
  sheep: ["Sheep’s milk cheese", "Schafskäse"],
  artichokes: ["Artichokes", "Artischocken"],
  rocket: ["Arugula", "Rucola"],
  grana: ["Grana cheese", "Grana"],
  buffalo: ["Buffalo mozzarella", "Büffelmozzarella"],
  calabrian: ["Spicy Calabrian salami", "Scharfe kalabrische Salami"],
  hotChili: ["Hot chili peppers", "Scharfe Chilischoten"],
  onion: ["Onion", "Zwiebel"],
  blend: ["A blend of four cheeses", "Vier Käsesorten"],
  mortadella: ["Mortadella", "Mortadella"],
  ricotta: ["Ricotta", "Ricotta"],
  pistachios: ["Pistachios", "Pistazien"],
  parmaHam: ["Parma ham", "Parmaschinken"],
  burrata: ["Burrata", "Burrata"],
  pesto: ["Basil pesto", "Basilikumpesto"],
  chicken: ["Grilled chicken breast", "Gegrillte Hühnerbrust"],
  peppers: ["Bell peppers", "Paprika"],
  corn: ["Sweetcorn", "Mais"],
  neapolitan: ["Neapolitan salami", "Neapolitanische Salami"],
  ham: ["Cooked pork ham", "Schweinekochschinken"],
  speck: ["Speck", "Speck"],
  chili: ["Chili peppers", "Chilischoten"],
  olives: ["Olives", "Oliven"],
  gorgonzola: ["Gorgonzola", "Gorgonzola"],
  parmesan: ["Parmesan", "Parmesan"],
  tuna: ["Tuna", "Thunfisch"],
  anchovies: ["Anchovies", "Sardellen"],
  capers: ["Capers", "Kapern"],
  mixedSeafood: ["Mixed seafood", "Meeresfrüchte"],
  pizzaDough: ["Pizza dough", "Pizzateig"],
  nutellaSpread: ["Nutella", "Nutella"],
  banana: ["Banana", "Banane"],
  nuts: ["Nuts", "Nüsse"],
} as const;

function photo(key: string) {
  return `/menu/products/${key}.webp`;
}

export type Ingredient = keyof typeof ingredientLabels;
type DrinkGroup = "beer" | "soft" | "water";
type PizzaGroup = Exclude<keyof typeof categories, DrinkGroup>;
function pizza<K extends string>(id: string, key: K, name: string, category: PizzaGroup, price: number,
  ingredients: Ingredient[], promo = false) {
  const vegetarian = category === "garden" || key === "formaggi" || category === "dessert";
  return {
    id, key, name, category, price, ingredients, promo, vegetarian,
    spicy: category === "hot" || ingredients.includes("chili"),
    image: photo(key),
    angledPhoto: photo(key + "-angled"), offerPhoto: photo(key + "-offer"),
    ...(promo ? {originalPrice: price + 2} : {}),
    rating: promo ? 4.7 : 4.6, ratings: promo ? 184 : 100,
    starCounts: promo ? [147, 25, 8, 3, 1] : [70, 23, 5, 1, 1],
  };
}

// Keep Margherita's saved id. Never repurpose the other legacy ids (1, 3–6).
export const menu = [
  pizza("2", "margherita", "Margherita", "garden", 17, ["freshBasil","mozzarella","tomatoSauce"], true),
  pizza("7", "marinara", "Marinara", "garden", 11, ["garlic","oregano","oil","tomatoSauce"]),
  pizza("8", "funghi", "Funghi", "garden", 14, ["freshMushrooms","mozzarella","tomatoSauce"]),
  pizza("9", "caprese", "Caprese", "garden", 15, ["cherry","freshBasil","mozzarella","tomatoSauce"], true),
  pizza("10", "vegetariana", "Vegetariana", "garden", 16, ["vegetables","mozzarella","tomatoSauce"]),
  pizza("11", "spinaci", "Spinaci", "garden", 15, ["spinach","sheep","mozzarella","tomatoSauce"]),
  pizza("12", "carciofini", "Carciofini", "garden", 16, ["artichokes","sheep","cherry","mozzarella","tomatoSauce"]),
  pizza("13", "rucola", "Rucola", "garden", 16, ["rocket","grana","cherry","oil","mozzarella","tomatoSauce"]),
  pizza("14", "bufalina", "Bufalina", "garden", 18, ["buffalo","rocket","cherry","tomatoSauce"]),
  pizza("15", "piccante", "Piccante", "hot", 17, ["calabrian","mozzarella","tomatoSauce"], true),
  pizza("16", "diavolo", "Diavolo", "hot", 18, ["calabrian","hotChili","onion","garlic","mozzarella","tomatoSauce"]),
  pizza("17", "formaggi", "Quattro Formaggi", "white", 17, ["blend"]),
  pizza("18", "mortadellaPistachio", "Mortadella & Pistachio", "white", 19, ["mortadella","ricotta","pistachios","oil"]),
  pizza("19", "burrataParma", "Burrata & Parma", "white", 21, ["parmaHam","burrata","cherry","pesto"]),
  pizza("20", "pollo", "Pollo", "meat", 18, ["chicken","peppers","corn","buffalo","tomatoSauce"]),
  pizza("21", "salamiPizza", "Salami", "meat", 16, ["neapolitan","mozzarella","tomatoSauce"], true),
  pizza("22", "cardinale", "Cardinale", "meat", 15, ["ham","mozzarella","tomatoSauce"]),
  pizza("23", "provinciale", "Provinciale", "meat", 18, ["ham","speck","corn","chili","mozzarella","tomatoSauce"]),
  pizza("24", "capricciosa", "Capricciosa", "meat", 18, ["ham","mushrooms","olives","artichokes","mozzarella","tomatoSauce"]),
  pizza("25", "roma", "Roma", "meat", 19, ["ham","speck","neapolitan","mozzarella","tomatoSauce"]),
  pizza("26", "tirolese", "Tirolese", "meat", 18, ["speck","mushrooms","gorgonzola","mozzarella","tomatoSauce"]),
  pizza("27", "parma", "Parma", "meat", 19, ["parmaHam","rocket","parmesan","mozzarella","tomatoSauce"]),
  pizza("28", "calzone", "Calzone", "meat", 16, ["ham","mushrooms","mozzarella","tomatoSauce"]),
  pizza("29", "tonno", "Tonno", "seafood", 16, ["tuna","onion","olives","mozzarella","tomatoSauce"]),
  pizza("30", "taormina", "Taormina", "seafood", 17, ["anchovies","capers","olives","cherry","tomatoSauce"]),
  pizza("31", "frutti", "Frutti di Mare", "seafood", 20, ["mixedSeafood","garlic","mozzarella","tomatoSauce"]),
  pizza("32", "nutellaBanana", "Nutella & Banana", "dessert", 13, ["nutellaSpread","banana","nuts","pizzaDough"]),
];

export type MenuItem = (typeof menu)[number];

export function recipe(item: MenuItem, de = false) {
  const ingredients = item.ingredients.map(key => ingredientLabels[key][de ? 1 : 0]).join(", ");
  const note = item.category === "white" ? (de ? "Ohne Tomatensauce" : "No tomato sauce")
    : ["marinara", "taormina"].includes(item.key) ? (de ? "Ohne Käse" : "No cheese")
    : item.key === "calzone" ? (de ? "Gefüllte Pizzatasche" : "Folded pizza") : "";
  return note ? `${note} · ${ingredients}` : ingredients;
}

function drink(id: string, name: string, category: DrinkGroup, ml: number | null, cents: number, de = name) {
  return { id: "side-" + id, name, en: name, de, category, price: cents,
    size: ml ? ml + " ml" : "", alcoholFree: id === "naturgold",
    image: photo("side-" + id),
    angledPhoto: photo("side-" + id + "-angled") };
}

export const drinks = [
  drink("cola", "Coca-Cola", "soft", 330, 250),
  drink("zero", "Coca-Cola Zero", "soft", 330, 250),
  drink("sprite", "Sprite", "soft", 250, 260),
  drink("fanta", "Fanta Orange", "soft", 250, 260),
  drink("almdudler", "Almdudler", "soft", 350, 320),
  drink("peach", "Rauch Peach Iced Tea", "soft", 330, 310),
  drink("lemon-tea", "Rauch Lemon Iced Tea", "soft", 330, 310),
  drink("tonic", "Schweppes Tonic Water", "soft", 200, 290),
  drink("bitter", "Schweppes Bitter Lemon", "soft", 200, 290),
  drink("still", "Still Water", "water", null, 220, "Stilles Wasser"),
  drink("sparkling", "Sparkling Water", "water", null, 240, "Mineralwasser prickelnd"),
  drink("maerzen-300", "Schladminger Märzen", "beer", 300, 360),
  drink("maerzen-500", "Schladminger Märzen", "beer", 500, 490),
  drink("radler", "Gösser NaturRadler", "beer", 500, 450),
  drink("naturgold", "Gösser NaturGold", "beer", 500, 430),
];
export type Drink = (typeof drinks)[number];
