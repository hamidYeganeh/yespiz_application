"use client";

import { BackIcon } from "@/shared/icons/back-icon";
import { SlidingTabPanels } from "@/components/ui/sliding-tabs";
import { Button, SearchField } from "@heroui/react";
import { Icon } from "@/shared/icons/icon";
import { MenuFilterSheet } from "./menu-filter-sheet";
import { PageTransition } from "../components/page-transition";
import { restoreCatalogScroll } from "../components/smooth-scroll";
import { CatalogCategories, CatalogControls, CatalogSearch, SearchMotionIcon, categoryIndex, type Category } from "../catalog-controls";
import { LiveMenuCard, MenuCard } from "./menu-card";
import { SearchSuggestions, SearchAlternatives } from "./search-suggestions";
import { useLocale, useTranslations } from "next-intl";
import { memo, startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "@/shared/use-catalog";
import { Drinks } from "./drinks";
import { defaults, groups, toggle } from "./menu-filters";
import { menuViews, type Screen, type Taste } from "./menu-session";
import { useLiveCatalogState } from "./live-catalog";
import { useProfileValue } from "../profile/profile-data";

const CatalogCard = memo(MenuCard);

function normalizeSearch(value: string, locale: string) {
  return value.toLocaleLowerCase(locale).normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

// Keep the full transcript editable, but match common spoken requests against menu terms.
const filler = new Set(["i", "want", "would", "like", "a", "an", "please", "show", "me", "with",
  "ich", "mochte", "bitte", "eine", "mit"]);
// The spoken language may differ from the current screen language.
const searchAliases = new Map([
  ["margarita", "margherita"], ["amerikanische", "american"], ["klassische", "classic"],
  ["doppelte", "double"], ["basilikum", "basil"], ["scharfe", "spicy"], ["scharf", "spicy"],
  ["vegetarische", "vegetarian"], ["vegetarisch", "vegetarian"], ["pepperoni", "salami"],
]);
function searchWords(term: string, locale: string) {
  const words = normalizeSearch(term, locale).replace(/[.!?,-]/g, " ").split(/\s+/).filter(Boolean);
  const keywords = words.filter(word => !filler.has(word));
  return (keywords.length ? keywords : words).map(word => searchAliases.get(word) ?? word);
}

function searchText(values: (string | undefined)[], locale: string) {
  const raw = normalizeSearch(values.filter(Boolean).join(" "), locale);
  return raw + " " + searchWords(raw, locale).join(" ");
}

export function MenuBrowser({ sessionKey, openSearch, recommended, initialQuery, promo, category, initialTaste }: { sessionKey: string; openSearch: boolean; recommended: boolean; initialQuery: string; promo: boolean; category: string; initialTaste: Taste }) {
  const t = useTranslations("Application.browse");
  const dish = useTranslations("Application.menu");
  const locale = useLocale();
  const german = locale.startsWith("de");
  const { menu, drinks } = useCatalog();
  const soldOut = german ? "Derzeit nicht verfügbar" : "Currently unavailable";
  const { items: live, failed, retry } = useLiveCatalogState();
  const [restored] = useState(() => menuViews.get(sessionKey));
  const [screen, setScreen] = useState<Screen>(restored?.screen ?? (initialQuery ? "results" : openSearch ? "search" : "list"));
  const [query, setQuery] = useState(restored?.query ?? initialQuery);
  const [taste, setTaste] = useState<Taste>(restored?.taste ?? initialTaste);
  const [typed, setTyped] = useState(restored?.typed ?? initialQuery);
  const [recent, setRecent] = useProfileValue<string[]>("menu-searches", []);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousScreen = useRef(screen);
  useEffect(() => {
    if (previousScreen.current === screen) return;
    previousScreen.current = screen;
    if (screen !== "search") heading.current?.focus({ preventScroll: true });
  }, [screen]);
  const [filters, setFilters] = useState(restored?.filters ?? {...defaults, promo, cuisines: category ? [category] : []});
  const [filtersOpen, setFiltersOpen] = useState(false);

  useLayoutEffect(() => {
    menuViews.set(sessionKey, { screen, query, typed, taste, filters });
  }, [sessionKey, screen, query, typed, taste, filters]);

  function show(next: Screen) {
    startTransition(() => setScreen(next));
    restoreCatalogScroll(0);
  }
  function search(value: string) {
    const term = value.trim();
    setQuery(term);
    setTyped(term);
    if (term) {
      try {
        setRecent([term, ...recent.filter(item => normalizeSearch(item, locale) !== normalizeSearch(term, locale))].slice(0, 6));
      } catch { /* Search still works with storage disabled. */ }
    }
    show(term ? "results" : "list");
  }
  function editFilters() { setFiltersOpen(true); }
  function clearFilters() { setFilters(defaults); setTaste(""); }
  function viewAll() { clearFilters(); search(""); }
  const term = screen === "search" ? typed.trim() : query;
  const queryWords = searchWords(term, locale);
  const searching = queryWords.length > 0;
  const index = useMemo(() => {
    if (!searching) return null;
    return new Map(menu.map(item => {
      const name = dish(item.key);
      const text = searchText([
        name, dish(`${item.key}Short`), t("pizza"), t("italian"), t(item.category), item.category,
        ...item.ingredients.map(ingredient => dish(ingredient)),
        item.vegetarian ? `${t("vegetarian")} vegetarian` : undefined,
        item.spicy ? `${t("spicy")} spicy` : undefined,
      ], locale);
      return [item.id, { text, name: searchWords(name, locale) }];
    }));
  }, [searching, menu, locale, dish, t]);
  function matchesSearch(values: (string | undefined)[]) {
    if (!searching) return true;
    const text = searchText(values, locale);
    return queryWords.every(word => text.includes(word));
  }
  const filtered = Boolean(taste || filters.promo || filters.cuisines.length);
  const advanced = filters.cuisines.length > 0 || filters.sort !== defaults.sort;
  const activeCategory = filters.promo ? "promo" : taste || "all";
  function chooseCategory(key: Category) {
    setTaste(key === "spicy" || key === "vegetarian" ? key : "");
    setFilters(current => ({ ...current, cuisines: [], promo: key === "promo" }));
  }
  const beverages = filters.cuisines.includes("beverages");
  const drinkResults = beverages || (term && !filtered) ? drinks.filter(item => matchesSearch([
    item.name, item.de, item.size, item.category, t(item.category), t("beverages"), "drinks Getränke",
    item.alcoholFree ? "alcohol-free alkoholfrei" : "",
  ])) : [];
  const eligible = menu.filter(item => (!filters.promo || item.promo)
    && (taste !== "vegetarian" || item.vegetarian)
    && (taste !== "spicy" || item.spicy)
    && (!filters.cuisines.length || filters.cuisines.includes(item.category)));
  const entries = eligible.filter(item => {
    const entry = index?.get(item.id);
    return !entry || queryWords.every(word => entry.text.includes(word));
  }).sort((a, b) => {
    if (filters.sort === "popularity") return b.ratings - a.ratings;
    if (filters.sort === "rating" || recommended) return b.rating - a.rating;
    if (index) {
      const score = (item: (typeof menu)[number]) => {
        const name = index.get(item.id)!.name;
        return queryWords.filter(word => name.includes(word)).length;
      };
      return score(b) - score(a);
    }
    return 0;
  });
  const liveItems = (live ?? []).filter(item => {
    if (filters.cuisines.length && !filters.cuisines.includes(item.category ?? "")) return false;
    const presentation = menu.find(entry => entry.id === item.id);
    return matchesSearch([item.name, item.category, presentation && dish(presentation.key), ...item.ingredients]);
  }).sort((first, second) => Number(second.available) - Number(first.available) ||
    (filters.sort === "popularity" ? second.ratingCount - first.ratingCount :
      filters.sort === "rating" || recommended ? second.rating - first.rating : 0));

  const count = entries.length + liveItems.length + drinkResults.length;
  const inSearch = screen !== "list";
  const content = (
    <div className={screen === "list" ? "catalog-list" : "browse browse-menu"} data-search={inSearch || undefined}>
      {screen === "list" && <h1 className="sr-only" tabIndex={-1} ref={heading}>{dish("menuTitle")}</h1>}
      {(screen === "search" || screen === "results") && <h1 ref={heading} tabIndex={-1} className="sr-only">
        {screen === "results" ? t("searchResults") : t("searchPizzas")}
      </h1>}
      {screen !== "list" && <header className="browse-header">
        <Button isIconOnly size="lg" className="browse-back" aria-label={t("back")} onPress={() => {
            if (screen === "results") { setTyped(query); show("search"); }
            else { setQuery(""); setTyped(""); show("list"); }
          }}><BackIcon /></Button>
        {screen === "search" ?
          <SearchField autoFocus className="browse-field" variant="secondary" aria-label={t("search")} value={typed}
            onChange={value => {
              setTyped(value);
              if (window.scrollY > 0) restoreCatalogScroll(0);
            }}
            onSubmit={value => { if (value.trim()) search(value); }}>
            <SearchField.Group><SearchMotionIcon /><SearchField.Input placeholder={t("search")} /><SearchField.ClearButton /></SearchField.Group>
          </SearchField> :
          <Button variant="ghost" className="browse-term menu-search-trigger" onPress={() => { setTyped(query); show("search"); }}>
            <SearchMotionIcon /><span>{query || t("search")}</span>
          </Button>}
        {(screen === "results" || (screen === "search" && term)) &&
          <Button isIconOnly className="browse-back" aria-label={t("filter")} aria-haspopup="dialog" aria-pressed={advanced} onPress={editFilters}><Icon name="slider-dot-two-horizontal" /></Button>}
      </header>}
      {screen === "search" && !term ? <SearchSuggestions recent={recent} entries={entries}
        onSearch={value => {
          clearFilters();
          search(value);
        }}
        onViewAll={viewAll}
      /> : <>
        {screen === "list" ? <CatalogControls>
          <CatalogSearch actions={{ search: () => show("search"), editFilters, filtered: advanced }} />
          <CatalogCategories active={filters.cuisines.length ? null : activeCategory} onSelect={chooseCategory} />
        </CatalogControls> : <CatalogCategories active={filters.cuisines.length ? null : activeCategory} onSelect={chooseCategory} />}
        <nav className="menu-sections" aria-label={t("cuisines")}>
          <span className="web-filter-heading" aria-hidden>{t("cuisines")}</span>
          {(["beverages","garden","white","meat","seafood","dessert"] as const).map(key =>
            <button type="button" key={key} aria-pressed={filters.cuisines.includes(key)}
              onClick={event => {
                // The pinned category rail can be used several rows down the menu.
                const rail = event.currentTarget.closest("nav");
                if (rail && window.scrollY && getComputedStyle(rail).position === "sticky") {
                  restoreCatalogScroll(0);
                }
                setTaste("");
                setFilters(current => ({ ...current, promo: false, cuisines: current.cuisines.includes(key) ? [] : [key] }));
              }}>{t(key)}</button>)}
        </nav>
        <SlidingTabPanels index={beverages ? 4 : categoryIndex(activeCategory)}>
          <div className="catalog-results">
            <div className="filter-badges">
              {[
                ...groups.cuisines.filter(value => filters.cuisines.includes(value) && (value === "hot" || filters.cuisines.length > 1)).map(value => ({
                  label:t(value), remove:() => setFilters(current => ({...current, cuisines:toggle(current.cuisines,value)})),
                })),
                ...groups.sort.filter(value => value !== defaults.sort && filters.sort === value).map(value => ({
                  label:t(value), remove:() => setFilters(current => ({...current, sort:defaults.sort})),
                })),
              ].map(({label,remove}) => <Button key={label} size="sm" variant="secondary" aria-label={t("removeFilter",{filter:label})} onPress={remove}>{label}<Icon name="close-x" /></Button>)}
            </div>
            {failed && <div>
              <p role="alert">{german ? "Die Speisekarte konnte nicht aktualisiert werden." : "Could not refresh the menu."}</p>
              <Button variant="secondary" onPress={retry}>{german ? "Erneut versuchen" : "Try again"}</Button>
            </div>}
            {!term && <p className="sample-note">{german ? "Demopreise" : "Demo prices"}</p>}
            <div className="browse-list">
              {term && count > 0 && <p className="browse-result-count" role="status">{t("resultCount", { count })}</p>}
              {entries.map((item, index) => <CatalogCard key={item.id} item={item} eager={index < 2} vertical quickAdd />)}
              {liveItems.map(item => <LiveMenuCard key={`live-${item.id}`} item={item} vertical availability={item.available ? undefined : soldOut} />)}
              {drinkResults.length > 0 && <Drinks entries={drinkResults} />}
              {!failed && !count && <SearchAlternatives term={term}
                entries={eligible} onClear={filtered ? clearFilters : undefined} onViewAll={viewAll} />}
            </div>
          </div>
        </SlidingTabPanels>
      </>}
      {filtersOpen && <MenuFilterSheet filters={filters} onApply={next => {
        if (next.cuisines.length) { setTaste(""); setFilters({...next, promo: false}); }
        else setFilters(next);
      }} onClose={() => setFiltersOpen(false)} />}
    </div>
  );
  // MainTabs already slides the list. Only nested screens need a page transition.
  return screen === "list" ? content : <PageTransition effect="slide" pageKey={screen}>{content}</PageTransition>;
}
