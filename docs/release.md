# Releasing Shelfwise on Google Play

What is ready in the repository, and the steps that need the owner's accounts. Nothing here is tied
to an account yet, and no signing key is in the repository.

## Ready in the repository

| Item                         | Where                                                                      |
| ---------------------------- | -------------------------------------------------------------------------- |
| App id                       | `io.github.mstfmert.shelfwise` (`app.json`)                                |
| Version                      | `1.0.0` (`app.json`, `package.json`)                                       |
| Build profiles               | `eas.json`: `development`, `preview` (APK), `production` (AAB)             |
| Version codes                | Managed by EAS (`appVersionSource: remote`, `autoIncrement` on production) |
| Store texts (en, de, tr)     | [`docs/store/listing.md`](store/listing.md)                                |
| Feature graphic, screenshots | `docs/store/feature-graphic.png`, `docs/screenshots/`                      |
| Privacy policy               | [`docs/privacy-policy.md`](privacy-policy.md)                              |
| Data safety answers          | [`docs/store/data-safety.md`](store/data-safety.md)                        |

## Before the first release

1. **Decide on crash reporting.** Without `EXPO_PUBLIC_SENTRY_DSN` the app sends no crash reports
   and the Data safety answers apply as written. With it, create a Sentry project, set the DSN as an
   EAS secret (never in the repository) and use the "with crash reporting" answers.
2. **Publish the privacy policy at a public URL.** Play needs a URL that works without signing in:
   for example the file on a public GitHub repository, or GitHub Pages.
3. **Check the merged manifest** of a release build for the permissions it really asks for
   (`android/app/build/intermediates/merged_manifests/release/`), and make the permissions section of
   the Data safety answers match.

## Steps that need accounts

### 1. Expo account and the first build

```bash
npx eas-cli login
npx eas-cli init                      # links the project; adds extra.eas.projectId to app.json
npx eas-cli build --profile production --platform android
```

On the first production build, let EAS create and store the **upload key**. EAS keeps it on Expo's
servers, so it never has to be on this machine. To keep a copy, download it with
`npx eas-cli credentials` and store it in a password manager, **not** in the repository (`*.jks`
and `*.keystore` are in `.gitignore`).

Play App Signing holds the real app signing key; the upload key only proves a build came from you,
and Google can reset it if it is lost.

### 2. Play Console

1. Create a developer account (one-time fee) and verify the identity.
2. **Create app**: name "Shelfwise: Pantry & Expiry", default language English (United States),
   app, free.
3. **Store listing**: paste the texts from `docs/store/listing.md`, add German and Turkish as
   translations, upload the icon (512 × 512), the feature graphic and 2 to 8 phone screenshots.
4. **App content**: privacy policy URL, ads (none), app access (no login), content rating
   questionnaire, target audience, Data safety (from `docs/store/data-safety.md`).
5. **Testing → Internal testing**: create a release, upload the `.aab` from EAS
   (or `npx eas-cli submit --platform android`, which needs a Play service account key; keep that
   JSON file outside the repository too), add testers by email.
6. New personal developer accounts must run a **closed test** with at least 12 testers for 14 days
   before they can apply for production access.
7. **Production**: promote the tested release, roll out to a percentage first.

## Every later release

1. Raise `version` in `app.json` and `package.json` (for example `1.1.0`); EAS raises the version
   code by itself.
2. `npm run check` and the Maestro flows (`npm run e2e`).
3. `npx eas-cli build --profile production --platform android`, then upload or `eas submit`.
4. Write release notes in Play Console (500 characters per language).

## A local release build for testing

To try a release build on an emulator without Metro and without any account:

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

The template signs this APK with the debug key. That is fine for testing but it cannot be uploaded
to Play.
