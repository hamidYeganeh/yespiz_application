# yespiz_application

Standalone mock-data copy of the Yespiz customer app. It runs without a Yespiz server, database, environment file, or credentials.

## Run locally

Use Node.js 22 or newer.

    npm ci
    npm run dev

Open http://localhost:7031. For a production export, run npm run build and serve the out directory using a static web server.

The menu, offers, reviews, account, addresses, and sample orders come from bundled fixtures. Basket, checkout, order status, favorites, and customer settings use local browser storage. Email code screens use 12345. Payments and delivery tracking are simulated, and support messages stay in the demo.

The app includes the shared icon font, translations, menu fixtures, and theme styles it uses. Runtime packages are listed in package.json and pinned in package-lock.json.

## Native projects

Run npm run android:sync or npm run ios:sync to build and copy the static site into the Capacitor projects. Open android in Android Studio or ios/App/App.xcodeproj in Xcode. iOS builds require macOS and Xcode.
