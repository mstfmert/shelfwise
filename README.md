# Shelfwise

Scan a grocery barcode, see what is in it, and keep track of when it expires.

Shelfwise is a local-first React Native app (Expo, TypeScript). It looks products up in
[Open Food Facts](https://world.openfoodfacts.org), keeps your pantry in SQLite on the device, reminds
you before food goes off, and shows how much you used versus threw away each month. No account and
no backend: your data never leaves the phone.

<p>
  <img src="docs/screenshots/product.png" alt="Product details for Coca-Cola Original: Nutri-Score E, NOVA group 4, additive E150d and nutrients per 100 ml" width="240">
  <img src="docs/screenshots/pantry.png" alt="Pantry list with expiry filters, an item that expires in 3 days and an undo snackbar" width="240">
  <img src="docs/screenshots/insights.png" alt="Insights: items in the pantry, a used and wasted chart for the last six months and a 50% waste rate" width="240">
</p>
<p>
  <img src="docs/screenshots/add-item.png" alt="Add to pantry form with name, quantity stepper, quick best-before choices and a date picker" width="240">
  <img src="docs/screenshots/pantry-de.png" alt="The pantry in German" width="240">
  <img src="docs/screenshots/notification.png" alt="An Android notification from Shelfwise" width="240">
</p>

## Features

- **Barcode scanning** with the camera (EAN-13, EAN-8, UPC-A), plus a manual entry field that
  checks the GTIN check digit before any network call.
- **Product details** from Open Food Facts: Nutri-Score, NOVA group, allergens, additives and
  nutrients per 100 g or 100 ml, with low/moderate/high levels based on the UK FSA front-of-pack
  thresholds (halved for drinks).
- **Graceful failure.** Unknown barcodes lead to "add by name". Offline, timeout, rate-limit and
  server errors each get their own message and a retry; previously seen products open from a local
  cache when the network is down.
- **Pantry** with quantity and best-before date, sorted by expiry and filtered by expired /
  expiring soon / fresh. Items are resolved as _used_ or _wasted_, with undo.
- **Expiry reminders** as local notifications at 09:00, 1 to 7 days before the date (configurable),
  rescheduled whenever the pantry changes.
- **Insights**: monthly used vs wasted chart for the last six months and an overall waste rate.
- **English, German and Turkish**, following the system language or chosen in settings.

## Accessibility

Built against the requirements the European Accessibility Act points to (EN 301 549 / WCAG 2.1 AA):

- Every control has a role and a label; icon-only buttons still announce their text.
- Pantry rows read as one summary and expose _used_, _wasted_ and _delete_ as accessibility
  actions, so screen-reader users do not have to swipe through every button.
- The quantity stepper is an adjustable control. Errors, scan results and toasts are announced.
- Text scales with the system font size; layouts wrap instead of truncating.
- All text and badge colour pairs in both light and dark themes are checked by a unit test against
  the WCAG 4.5:1 (text) and 3:1 (borders, chart bars) contrast ratios.
- Touch targets are at least 48 × 48 dp. Animations respect the system "reduce motion" setting.
- The undo snackbar stays twice as long when a screen reader is running.

## Architecture

```
src/
  app/            Expo Router screens (tabs: scan, pantry, insights, settings; product; add-item modal)
  domain/         Pure TypeScript: dates, expiry, stats, barcode validation, nutrient levels, reminder planning
  api/            Open Food Facts client: zod parsing, typed errors, timeout
  db/             SQLite schema migrations and repositories behind a small SqlDatabase interface
  data/           TanStack Query hooks, network-first product loader with cache fallback
  state/          Zustand stores (settings persisted in SQLite key-value storage, filters, toasts)
  notifications/  Reminder scheduling with expo-notifications
  i18n/           i18next setup and typed translation files
  ui/             Theme, contrast checks, formatting and shared components
  monitoring/     Optional Sentry setup
```

Decisions worth knowing:

- **The domain layer has no React or Expo imports** (enforced by ESLint), so expiry rules, stats
  and reminder planning are tested as plain functions.
- **Dates are `YYYY-MM-DD` strings** (a branded `LocalDate` type). Best-before dates have no time
  zone, and day differences are computed at UTC midnight so daylight-saving changes cannot shift them.
- **Repositories depend on a three-method `SqlDatabase` interface.** The app passes `expo-sqlite`;
  tests pass Node's built-in `node:sqlite`, so repository tests run real SQL, including the CHECK
  constraints, without mocking the database.
- **Schema migrations** are versioned with `PRAGMA user_version`.
- **Product lookups are network-first** and fall back to the SQLite cache only for transient errors
  (offline, timeout, 5xx, rate limit). A "not found" answer is never masked by an old cache entry.
- **Server state lives in TanStack Query, UI state in Zustand.** Query retries skip errors that
  cannot succeed on retry (invalid barcode, not found, bad response).
- **Reminders are rebuilt from the pantry** on every change (cancel all, schedule again), capped at
  60 to stay under the iOS limit of 64 pending notifications.

## Running it

Requirements: Node 22.5 or newer (Node 24 recommended), npm, and Android Studio with an emulator or
a device. The app uses native modules (camera, SQLite, notifications), so it runs in a development
build rather than Expo Go.

```bash
npm install
npm run android        # builds the debug app and starts Metro
```

Without a camera (for example on an emulator), type a barcode into the field under the viewfinder.
Some to try:

| Barcode         | Product                            |
| --------------- | ---------------------------------- |
| `5449000000996` | Coca-Cola Original (drink, NOVA 4) |
| `3017624010701` | Nutella (allergens)                |
| `8690000000005` | Not in the database: "add by name" |

Settings has a button that sends a test reminder after five seconds.

**Windows:** the native build of the gesture-handler and Reanimated libraries can exceed the
260-character path limit with the CMake that ships by default. Install CMake 3.31.6 from the SDK
manager and point Gradle at it in `android/local.properties` (the `android/` folder is generated by
`npx expo prebuild`, so set it again after a clean prebuild):

```properties
cmake.dir=C\:/path/to/android-sdk/cmake/3.31.6
```

### Configuration

| Variable                 | Purpose                                                     |
| ------------------------ | ----------------------------------------------------------- |
| `EXPO_PUBLIC_SENTRY_DSN` | Optional. Crash reporting is turned on only when it is set. |

Copy `.env.example` to `.env` to set it. Sentry is initialised with `sendDefaultPii: false`.

## Testing

```bash
npm run check          # typecheck + lint + tests
npm run test:coverage
npm run e2e            # Maestro flows, against a running app on an emulator or device
```

- **142 Jest tests in 14 suites**: domain rules, the Open Food Facts client against recorded API
  responses, repositories on a real SQLite database, the product loader's cache fallback, reminder
  scheduling, contrast ratios, shared components, and the scan and pantry screens with React Native
  Testing Library.
- **Coverage**: about 81 % of statements overall; 93 % in `domain`, 94 % in `api`, 97 % in `db`.
- **Maestro flows** in `.maestro/`: invalid barcode, product details, the add / used / undo
  lifecycle, and adding an unknown product by name. Flows tagged `network` call the live Open Food
  Facts API.
- **CI** (GitHub Actions) runs typecheck, ESLint, Prettier and the Jest suite with coverage on every
  push and pull request.

TypeScript runs in strict mode with `noUncheckedIndexedAccess`; `any` and non-null assertions are
lint errors, and so is any untranslated string in JSX.

## Building

The project is set up for [EAS Build](https://docs.expo.dev/build/introduction/) (`eas.json`):

```bash
npx eas-cli build --profile preview --platform android      # installable APK
npx eas-cli build --profile production --platform android   # Play Store bundle
```

This needs an Expo account; nothing in the repository is tied to one.

## Data and credits

Product data comes from [Open Food Facts](https://world.openfoodfacts.org), a free database built by
volunteers. The database is available under the
[Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/) and its contents under
the [Database Contents License](https://opendatacommons.org/licenses/dbcl/1-0/). Product images are
licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) by their contributors. The
app credits Open Food Facts on every product screen and in settings.

Requests identify the app with a `User-Agent` of `Shelfwise/0.1 (+https://github.com/mstfmert/shelfwise)`,
as the Open Food Facts API asks of all clients. Read-only lookups need no account.

Nutri-Score and NOVA values are shown as published by Open Food Facts; Shelfwise does not compute
them. The app is not medical or dietary advice.

## What this project demonstrates

- A complete React Native app with Expo SDK 58, Expo Router (typed routes), strict TypeScript,
  TanStack Query, Zustand, expo-sqlite, expo-camera, expo-notifications and Reanimated.
- Local-first data: versioned SQLite migrations, a repository layer tested against a real database,
  and an offline cache for API responses.
- Defensive API integration: schema validation with zod, typed error kinds, timeouts, selective
  retries and user-facing messages for each failure.
- Accessibility to WCAG 2.1 AA level, including automated contrast tests and screen-reader actions.
- Internationalisation in three languages with typed keys and plural rules.
- Testing at three levels (142 unit and component tests, screen tests, Maestro end-to-end flows)
  and CI on GitHub Actions.

## License

MIT, see [LICENSE](LICENSE). Product data is not covered by this license; see _Data and credits_.
