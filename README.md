# Shelfwise

Scan a grocery barcode, see what is in it, and keep track of when it expires.

**Download:** the Android APK (Android 7.0 or newer) is on the
[latest release](https://github.com/mstfmert/shelfwise/releases/latest). Shelfwise is not on Google Play yet.

Shelfwise is a local-first React Native app (Expo, TypeScript). It looks products up in
[Open Food Facts](https://world.openfoodfacts.org), keeps your pantry in SQLite on the device, shows
each morning what to use first, reminds you before food goes off, reads the printed expiry date with the
camera, suggests recipes for what needs using up, keeps a shopping list and a home screen widget, and
tracks how much you used versus threw away each month, in items and in money. No account and no backend: your data
never leaves the phone, and a JSON backup moves it to a new one.

<p>
  <img src="docs/screenshots/today.png" alt="Today screen: a ring of 3 items in the pantry, 1 expiring soon, a use-these-first card and counts per storage place" width="240">
  <img src="docs/screenshots/pantry.png" alt="Pantry with search, a fridge / freezer / cupboard switch, expiry filters and items with a days-left ring" width="240">
  <img src="docs/screenshots/item.png" alt="Item page for a six-pack of Coca-Cola: 3 days left, stored in the fridge, and a stepper to mark 2 of 6 as used or wasted" width="240">
</p>
<p>
  <img src="docs/screenshots/product.png" alt="Product details for Coca-Cola Original: Nutri-Score E, NOVA group 4, additive E150d and nutrients per 100 ml" width="240">
  <img src="docs/screenshots/edit-item.png" alt="Edit form with name, storage place, quantity stepper, quick best-before choices and a date picker" width="240">
  <img src="docs/screenshots/insights.png" alt="Insights: items in the pantry, a used and wasted chart for the last six months and a 33% waste rate" width="240">
</p>
<p>
  <img src="docs/screenshots/shopping.png" alt="Shopping list: three things to buy, two ticked off in the cart, and a button to put those two away in the pantry" width="240">
  <img src="docs/screenshots/batch.png" alt="Review screen after scanning two products: each with a storage place, quick best-before choices and a quantity, and a button to add both" width="240">
  <img src="docs/screenshots/insights-money.png" alt="Insights: used and wasted per month, and a money card with what was used and wasted this month and over six months, leaving out items without a price" width="240">
</p>
<p>
  <img src="docs/screenshots/onboarding.png" alt="First page of the introduction: scan as you put things away, with a skip link and a next button" width="240">
  <img src="docs/screenshots/pantry-de.png" alt="The pantry in German" width="240">
  <img src="docs/screenshots/notification.png" alt="An Android notification from Shelfwise" width="240">
</p>
<p>
  <img src="docs/screenshots/scan-date.png" alt="Reading the date: the camera read BEST BEFORE 19.12.2026 off a milk label and offers it, with the production date left out" width="240">
  <img src="docs/screenshots/recipes.png" alt="Recipe suggestions: a spinach and cheese frittata first because the spinach expires in three days, then French toast and pancakes for the milk, each with what is still to buy" width="240">
  <img src="docs/screenshots/widget.png" alt="The Use soon widget on the Android home screen, listing three items with their days left" width="240">
</p>

## Features

- **Introduction** on first launch: three short pages, skippable, and available again from settings.
- **Today** screen: a summary ring of expired, expiring and fresh items, a "use these first" strip
  with one-tap "used", counts per storage place, this month's used / wasted numbers (and the money
  wasted, when items have prices) and what is left on the shopping list.
- **Barcode scanning** with the camera (EAN-13, EAN-8, UPC-A), plus a manual entry field that
  checks the GTIN check digit before any network call.
- **Batch scanning** after a shop: switch the scanner to "Several", scan everything (a repeat of the
  same code within a moment is ignored), then review names, places and dates on one screen and add it
  all at once.
- **Reading the expiry date** off the pack: the camera takes one photo, text recognition runs on the
  device (ML Kit), and a parser finds the dates in it: `15.06.2027`, `2027-06-15`, `15 JUN 2027`,
  `06/2027` (end of month) and German and Turkish month names, with common OCR slips (`O` for `0`,
  `l` for `1`) repaired. A date after "EXP", "MHD" or "SKT" wins over one after "PROD", and an
  ambiguous `05/06/2027` is offered both ways. You pick the right one; the photo is deleted straight away.
  A photo from the gallery works too.
- **Recipe suggestions** from a bundled catalogue of 27 recipes in three languages, matched against the
  pantry by ingredient (`Vollmilch` and `süt` both count as milk). Recipes that rescue food expiring in
  the next three days rank first; a recipe page shows what you have, what is missing, and puts the
  missing ingredients on the shopping list in one tap. Works offline, like the rest of the app.
- **Home screen widget** (Android): "Use soon" lists the items to use first with their days left,
  in the app's language and the system's light or dark theme. A row opens that item; it resizes from
  one row to six and updates whenever the pantry changes.
- **Product details** from Open Food Facts: Nutri-Score, NOVA group, allergens, additives and
  nutrients per 100 g or 100 ml, with low/moderate/high levels based on the UK FSA front-of-pack
  thresholds (halved for drinks).
- **Graceful failure.** Unknown barcodes lead to "add by name". Offline, timeout, rate-limit and
  server errors each get their own message and a retry; previously seen products open from a local
  cache when the network is down.
- **Pantry** with quantity, best-before date and storage place (fridge, freezer, cupboard), sorted by
  expiry. Search ignores case and accents ("sut" finds "Süt"); filters by place and by expired /
  expiring soon / fresh.
- **Swipe** an item right when it was used, left when it was wasted, with undo. Tap it for its page:
  use part of a multipack ("2 of 6 yoghurts"), edit its details, move it to the freezer, or delete it.
- **Shopping list.** One tap puts a finished item (or a product page) on the list; adding it twice
  raises the quantity instead of making a duplicate. Tick things off in the shop, then "put away" moves
  the whole cart into the pantry in one transaction.
- **Prices** (optional, per item). Using part of a multipack splits the price with it, so the money
  statistics stay exact.
- **Expiry reminders** as local notifications, 1 to 7 days before the date, at a time you choose
  (09:00 by default), rescheduled whenever the pantry changes.
- **Insights**: monthly used vs wasted chart for the last six months, an overall waste rate, and what
  the used and wasted food was worth this month and over six months.
- **Backup and restore** as a JSON file through the system share sheet. A restore is validated with
  zod first, shows what the file contains, asks before replacing anything, and runs in one
  transaction, so a broken file can never leave half the data behind.
- **English, German and Turkish**, following the system language or chosen in settings.

## Design

A small design system in `src/ui`: Inter at five weights, a warm neutral palette with one green
accent, tonal surfaces instead of borders, soft shadows in the light theme, and a hand-drawn vector
icon (a leaf whose veins are barcode bars, sources in `assets/source`). Screens use layout animations,
skeleton placeholders while loading, and haptic feedback for swipes, steppers and tab changes.

## Accessibility

Built against the requirements the European Accessibility Act points to (EN 301 549 / WCAG 2.1 AA):

- Every control has a role and a label; icon-only buttons still announce their text.
- Pantry rows read as one summary (name, quantity, place, expiry) and expose _used_, _wasted_,
  _edit_ and _delete_ as accessibility actions, so nothing depends on the swipe gesture.
- Expiry status is shown by an icon as well as a colour, and selected chips get a check mark.
- Quantity steppers are adjustable controls. Errors, scan results and toasts are announced.
- Text scales with the system font size; layouts wrap instead of truncating.
- All text and badge colour pairs in both light and dark themes are checked by a unit test against
  the WCAG 4.5:1 (text) and 3:1 (borders, chart bars) contrast ratios.
- Touch targets are at least 48 × 48 dp. Animations respect the system "reduce motion" setting.
- The undo snackbar stays twice as long when a screen reader is running.

## Architecture

```
src/
  app/            Expo Router screens (tabs; product, item, add-item, scan-date, recipes, shopping,
                  batch, onboarding)
  domain/         Pure TypeScript: dates, expiry, stats, money, backup format, barcode validation,
                  nutrient levels, reminder planning, expiry-date text parsing, recipe matching
  ocr/            On-device text recognition (expo-text-extractor)
  widget/         Android home screen widget: model, layout, headless task handler
  api/            Open Food Facts client: zod parsing, typed errors, timeout
  db/             SQLite schema migrations and repositories behind a small SqlDatabase interface
  data/           TanStack Query hooks, network-first product loader with cache fallback
  state/          Zustand stores (settings persisted in SQLite key-value storage, batch drafts, filters, toasts)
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
- **Schema migrations** are versioned with `PRAGMA user_version`; version 2 added the storage place,
  version 3 prices and the shopping list. Each is tested by upgrading a database of the version before.
- **Money is stored in whole cents** (integers, never floats), typed as text in the user's own decimal
  style ("2,49" or "2.49") and shown in the device's currency.
- **Onboarding is a route guard**, not a redirect: `Stack.Protected` shows either the introduction or
  the app, and the splash screen stays up until the persisted settings have loaded, so the first frame
  is already the right screen.
- **Partial use splits the row.** Taking 2 of 6 lowers the item to 4 and inserts a resolved copy of
  2 in one transaction, so monthly statistics count exactly what was used or wasted, and undo
  reverses both steps.
- **Product lookups are network-first** and fall back to the SQLite cache only for transient errors
  (offline, timeout, 5xx, rate limit). A "not found" answer is never masked by an old cache entry.
- **Server state lives in TanStack Query, UI state in Zustand.** Query retries skip errors that
  cannot succeed on retry (invalid barcode, not found, bad response).
- **The widget is drawn in a headless JS task.** Android may ask for it while the app is closed, so the
  task handler opens its own SQLite connection, loads the language from persisted settings and closes
  the connection again. While the app runs, a hook redraws it whenever the pantry query changes.
- **Recipes are a bundled catalogue, not an API.** Free recipe APIs either forbid use in published apps
  or need a key in the app; a catalogue keeps the app offline and the data on the phone. Ingredient
  matching works on folded words in three languages and is unit-tested together with the catalogue's
  integrity (every recipe complete in every language).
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

Settings has a button that sends a test reminder after five seconds, and the backup buttons.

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

- **315 Jest tests in 30 suites**: domain rules (expiry, search, partial use, money, backup validation, reading
  dates out of OCR text, recipe matching and the recipe catalogue's integrity), the Open
  Food Facts client against recorded API responses, repositories on a real SQLite database (pantry, shopping list,
  backup and restore), the product loader's cache fallback, reminder scheduling, the batch store, contrast ratios,
  shared components, the home screen widget (its model, layout and headless task handler), and the Today, scan,
  pantry, item, shopping list, batch, date reading, recipes, onboarding and settings screens with React Native
  Testing Library.
- **Coverage**: about 86 % of statements overall; 97 % in `domain`, 94 % in `api`, 99 % in `db`.
- **Maestro flows** in `.maestro/`: the introduction, invalid barcode, product details, adding an item and
  marking it used by swiping and from its page (with undo), using part of a multipack, giving it a price and moving
  the rest to the freezer, adding an unknown product by name, the shopping list (tick an item and put it away),
  scanning several products in a row, a recipe suggestion that puts the missing ingredients on the list, and
  opening date reading without camera access. Flows tagged `network` call the live Open Food
  Facts API.
- **CI** (GitHub Actions) runs typecheck, ESLint, Prettier and the Jest suite with coverage on every
  push and pull request.

TypeScript runs in strict mode with `noUncheckedIndexedAccess`; `any` and non-null assertions are
lint errors, and so is any untranslated string in JSX.

## Building and releasing

The project is set up for [EAS Build](https://docs.expo.dev/build/introduction/) (`eas.json`):

```bash
npx eas-cli build --profile preview --platform android      # installable APK
npx eas-cli build --profile production --platform android   # Play Store bundle
```

This needs an Expo account; nothing in the repository is tied to one. [`docs/release.md`](docs/release.md)
walks through the Play Store release, and the store texts in three languages, the
[privacy policy](docs/privacy-policy.md) and the Data safety answers are in `docs/`.

## Data and credits

Product data comes from [Open Food Facts](https://world.openfoodfacts.org), a free database built by
volunteers. The database is available under the
[Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/) and its contents under
the [Database Contents License](https://opendatacommons.org/licenses/dbcl/1-0/). Product images are
licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) by their contributors. The
app credits Open Food Facts on every product screen and in settings.

Requests identify the app with a `User-Agent` of `Shelfwise/1.0 (+https://github.com/mstfmert/shelfwise)`,
as the Open Food Facts API asks of all clients. Read-only lookups need no account.

Nutri-Score and NOVA values are shown as published by Open Food Facts; Shelfwise does not compute
them. The app is not medical or dietary advice.

## What this project demonstrates

- A complete React Native app with Expo SDK 58, Expo Router (typed routes), strict TypeScript,
  TanStack Query, Zustand, expo-sqlite, expo-camera, expo-notifications, Reanimated, on-device text
  recognition (ML Kit) and an Android home screen widget rendered from React in a headless JS task.
- Local-first data: versioned SQLite migrations, a repository layer tested against a real database,
  and an offline cache for API responses.
- Defensive API integration: schema validation with zod, typed error kinds, timeouts, selective
  retries and user-facing messages for each failure.
- Accessibility to WCAG 2.1 AA level, including automated contrast tests and screen-reader actions.
- Internationalisation in three languages with typed keys and plural rules.
- Testing at three levels (315 unit and component tests, screen tests, Maestro end-to-end flows)
  and CI on GitHub Actions.

## License

MIT, see [LICENSE](LICENSE). Product data is not covered by this license; see _Data and credits_.
