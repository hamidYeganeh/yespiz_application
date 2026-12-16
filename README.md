# yespiz_application

Standalone mock-data copy of the Yespiz customer app. It runs without a Yespiz server, database, environment file, or credentials.

## Run locally

Use Node.js 22 or newer.

    npm ci
    npm run dev

Open http://localhost:7031. For a production export, run npm run build and serve the out directory using a static web server.

The menu, offers, reviews, account, addresses, and sample orders come from bundled fixtures. Basket, checkout, order status, favorites, and customer settings use local browser storage. Email code screens use 12345. Payments and delivery tracking are simulated, and support messages stay in the demo.

The launch screen waits for the local app to render. To also gate startup on a server, set `NEXT_PUBLIC_YESPIZ_READY_URL` before building to a public health endpoint that accepts GET and returns 2xx when ready. Allow the web and Capacitor origins if using a different host. Leave it unset for the offline demo.

After demo sign-in or registration, a local flag remembers member mode until logout. Guest mode stays in the current tab. The flag is only for the mock app and does not authenticate a user with a server.

The app includes the shared icon font, translations, menu fixtures, and theme styles it uses. Runtime packages are listed in package.json and pinned in package-lock.json.

## Product catalog

The demo menu in `src/shared/base-menu.ts` contains 27 pizzas and 14 drinks. Schladminger Märzen has separate IDs for 300 ml and 500 ml. Water has no specified volume. Recipes and sizes follow the supplied menu. Prices, offers and reviews are examples.

Open `/admin/` or choose Settings → Demo tools → Product admin to search recipes, edit or reset a price, copy a prompt or download the full price list and prompt book. Price overrides are stored in cents in local storage and apply to this browser or app installation, including its open basket. This demo screen has no access controls or server sync. It must not be used as a production price authority.

The 111 generated WebP images in `public/menu/products/` correspond to the prompts in `YESPIZ-prompts.md`. Each pizza key and drink ID identifies its own square photo, shared by the menu, details, basket and orders. Featured shots use the same key with `-angled` and pizza banners use `-offer`. Select a placement in the product editor to preview or download its image. Drink packaging is illustrative and should be checked against the actual stock before release.

## Native projects

Run npm run android:sync or npm run ios:sync to build and copy the static site into the Capacitor projects. Open android in Android Studio or ios/App/App.xcodeproj in Xcode. iOS builds require macOS and Xcode.
