# yespiz_application

Standalone mock-data copy of the Yespiz customer app. It runs without a Yespiz server, database, environment file, or credentials.

## Run locally

Use Node.js 22 or newer.

    npm ci
    npm run dev

The installed app and the public website have separate entry points. Both can run at the same time.

| Target | Local preview | Static export |
| --- | --- | --- |
| App with intro, bottom navigation and sheets | `npm run dev` on http://localhost:7031 | `npm run build` → `out/` for Capacitor |
| Public website with homepage, header and dialogs | `npm run dev:web` on http://localhost:7032 | `npm run build:web` → `out-web/` |

The target selects the shell at build time, independent of screen width. Keep website navigation and layout styles in `src/app/components/website.tsx`, `desktop.css` and `website.css`. The app uses `src/shell.tsx` and its own screen controls. The two previews share menu and order logic but browser storage is separate on each port.

The menu, offers, reviews, account, addresses, and sample orders come from bundled fixtures. Basket, checkout, order status, favorites, and customer settings use local browser storage. Email code screens use 12345. Payments and delivery tracking are simulated, and support messages stay in the demo.

The launch screen waits for the local app to render. To also gate startup on a server, set `NEXT_PUBLIC_YESPIZ_READY_URL` before building to a public health endpoint that accepts GET and returns 2xx when ready. Allow the web and Capacitor origins if using a different host. Leave it unset for the offline demo.

After demo sign-in or registration, a local flag remembers member mode until logout. Guest mode stays in the current tab. The flag is only for the mock app and does not authenticate a user with a server.

The app includes the shared icon font, translations, menu fixtures, and theme styles it uses. Runtime packages are listed in package.json and pinned in package-lock.json.

## Product catalog

### Pizza customization

Run `npm run recipes` with Node 22.6+ alongside the local previews. The loopback service on port 7033 shares ingredient settings between the app and website. In `/admin/`, open a pizza and use **Pizza customization** to allow removal, half portions and up to three paid or free extra portions. Optional toppings start at zero. Use **Save rules** to persist changes to `.data/recipes.json`. Base product prices remain separate and device-local. Run `npm run test:recipes` to check the rules.

The demo API limits edits to the local preview origins. Keep it on loopback. A deployed app needs its own hosted service with authenticated administration. To connect a static build, set `NEXT_PUBLIC_YESPIZ_RECIPE_URL` to the full recipes endpoint before building. Without this setting, static exports use bundled defaults and device-local edits. A connected client caches the last successful response for offline use. The simulated checkout validates selected portions against the loaded rules and preserves them on the receipt.

The demo menu in `src/shared/base-menu.ts` contains 27 pizzas and 14 drinks. Schladminger Märzen has separate IDs for 300 ml and 500 ml. Water has no specified volume. Recipes and sizes follow the supplied menu. Prices, offers and reviews are examples.

Open `/admin/` or choose Settings → Demo tools → Product admin to search recipes, edit or reset a price, copy a prompt or download the full price list and prompt book. Price overrides are stored in cents in local storage and apply to this browser or app installation, including its open basket. This demo screen has no access controls or server sync. It must not be used as a production price authority.

The 111 generated WebP images in `public/menu/products/` correspond to the prompts in `YESPIZ-prompts.md`. Each pizza key and drink ID identifies its own square photo, shared by the menu, details, basket and orders. Featured shots use the same key with `-angled` and pizza banners use `-offer`. Select a placement in the product editor to preview or download its image. Drink packaging is illustrative and should be checked against the actual stock before release.

## Native projects

Run npm run android:sync or npm run ios:sync to build and copy the static site into the Capacitor projects. Open android in Android Studio or ios/App/App.xcodeproj in Xcode. iOS builds require macOS and Xcode.
