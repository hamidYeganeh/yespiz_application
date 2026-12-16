import type { MenuItem, Drink } from "../../shared/base-menu";

export type Product = MenuItem | Drink;

const direction: Record<MenuItem["key"], string> = {
  margherita: "Let the basil leaves sit lightly on ivory cheese pools, with streaks of bright red sauce showing through.",
  marinara: "Thin garlic petals, tiny oregano flecks and glints of oil on a deep red surface. No cheese, white patches or cheese pull.",
  funghi: "Show paper-thin mushroom slices with lightly roasted edges and clearly visible gills.",
  caprese: "Alternate bright cherry tomato halves, small mozzarella pools and fresh green basil.",
  vegetariana: "Arrange a restrained mix of seasonal vegetables in irregular shapes, with delicate char at the edges.",
  spinaci: "Layer glossy wilted spinach and snowy crumbles of sheep’s milk cheese, with distinct green and white textures.",
  carciofini: "Show tender artichoke wedges with visible layers between little tomato halves and white cheese crumbles.",
  rucola: "Keep the peppery leaves fresh and airy, with thin curled Grana shavings catching the light.",
  bufalina: "Show soft white buffalo mozzarella in generous islands with arugula and juicy halved tomatoes.",
  piccante: "Scatter curled Calabrian salami discs over the cheese, crisp orange edges with little glints of chili oil.",
  diavolo: "Distinguish fine hot chili rings and onion crescents from the larger dark red salami discs, with delicate garlic slices.",
  formaggi: "A marbled ivory and pale gold surface with four intermingled creamy textures, caramelized bubbles and no garnish.",
  mortadellaPistachio: "Loose pink mortadella ribbons with characteristic white flecks, piped ricotta and crushed green pistachio.",
  burrataParma: "A luminous pouch of burrata at the centre, delicate translucent folds of Parma ham, red tomato jewels and pesto droplets.",
  pollo: "Show juicy grilled chicken with sear marks, narrow pepper strips and golden corn kernels.",
  salamiPizza: "Evenly scatter thin ruby Neapolitan salami rounds with visible fat marbling over melted mozzarella.",
  cardinale: "Soft pale pink ribbons of cooked ham, gently crisp at the corners, not round salami.",
  provinciale: "Contrast broad pink ham folds with thin speck strips, golden kernels and bright chili rings.",
  capricciosa: "Balance distinct artichoke hearts, mushrooms, olives and cooked ham evenly across the pie.",
  roma: "Show three distinct cuts: thin salami discs, smoky speck strips, soft cooked ham folds.",
  tirolese: "Use dark roasted mushrooms, fine speck ribbons and pockets of ivory Gorgonzola with faint blue veins.",
  parma: "Fine translucent folds of prosciutto, fresh arugula and delicate Parmesan curls added after baking.",
  calzone: "One folded half-moon with a pinched seam and a gently domed, blistered crust. Small opening at one end revealing the filling. No exposed toppings, flat disc or detached slice.",
  tonno: "Flaked tuna in small irregular clusters, thin onion crescents and glossy olives.",
  taormina: "Show slender anchovy fillets, tiny capers, olives and bright cherry tomatoes on red sauce. Absolutely no cheese or cheese pull.",
  frutti: "Small varied pieces of mixed seafood, delicately cooked with a moist sheen and tiny slivers of garlic.",
  nutellaBanana: "Glossy chocolate hazelnut swirls, fresh pale banana coins and crunchy chopped nuts. No tomato, cheese, herbs, savory toppings or cheese pull.",
};

export function prompts(item: Product, description: string) {
  const lighting = "Premium YESPIZ food photography. Warm directional softbox from upper left, subtle amber rim light, realistic microtexture, crisp focus, natural color. No people, hands, props, utensils, lettering overlays or watermarks.";
  const cutout = "Square 2048 × 2048, transparent alpha background, complete silhouette with 5% breathing room. No plate, surface, cast shadow, halo or checkerboard.";
  if ("size" in item) {
    const subject = [item.name, item.size, item.alcoholFree ? "Alcohol-free" : ""].filter(Boolean).join(" ");
    const pack = item.category === "water" ? "Unbranded clear water bottle with no printed volume. " + (item.id === "side-still" ? "Still, no bubbles." : "Fine visible carbonation.")
      : "Match the supplied real packaging reference exactly, including the brand, label and volume. Do not invent text or make health claims.";
    const scene = `One chilled ${subject}. ${pack} Realistic condensation beads and tight specular highlights. ${lighting}`;
    return [
      { label: "Menu & basket", file: item.id + ".webp", text: `${scene} Upright, straight-on studio packshot. ${cutout}` },
      { label: "Feature", file: item.id + "-angled.webp", text: `${scene} Rotate the same package 12 degrees clockwise, label still facing camera. ${cutout}` },
    ];
  }
  const subject = `One ${item.name} pizza. Exact recipe: ${description}. No other toppings. ${direction[item.key]} Hand-stretched golden crust with subtle wood-fired leopard spots. ${lighting}`;
  const crop = item.key === "calzone" ? "half-moon" : "round pie";
  const lift = item.key !== "calzone" && item.ingredients.includes("mozzarella") ? "Pull one slice slightly toward lower left with a few fine mozzarella strands." : "Keep the pizza intact.";
  const backdrop = {garden:"golden mango",hot:"paprika orange",white:"warm pistachio",meat:"sunlit peach",seafood:"soft lemon",dessert:"honey caramel"}[item.category];
  return [
    { label: "Menu, detail & basket", file: item.key + ".webp", text: `${subject} Directly overhead, optical axis perpendicular to the pizza. Center the uncut ${crop}, no perspective distortion. ${cutout}` },
    { label: "Home", file: item.key + "-angled.webp", text: `${subject} Use the overhead image as the same pizza reference. Dynamic three-quarter view from 32 degrees above the horizon, long axis rising from lower left to upper right. Show the crust thickness. ${lift} ${cutout}` },
    { label: "Offers", file: item.key + "-offer.webp", text: `${subject} Wide 2:1 campaign photo, 2400 × 1200. Same toppings as the overhead reference. Close three-quarter perspective, crust in the foreground. Pizza fills the right 58%, cropped at the right and bottom edges, soft contact shadow on a seamless ${backdrop} gradient. Leave the left 42% clean for app copy. No graphic elements.` },
  ];
}

export function promptBook(items: Product[], describe: (item: Product) => string) {
  return ["# YESPIZ · Menu photography", "Generate the first view of each product first. Use it as the reference for the remaining views. Export transparent assets with alpha. Filenames are suggested production targets.",
    ...items.map(item => [
      "## " + item.name + ("size" in item && item.size ? " · " + item.size : ""),
      ...prompts(item, describe(item)).map(prompt => "### " + prompt.label + " · " + prompt.file + "\n\n" + prompt.text),
    ].join("\n\n")),
  ].join("\n\n");
}
