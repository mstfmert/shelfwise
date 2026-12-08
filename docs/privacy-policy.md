# Shelfwise privacy policy

_Last updated: 8 December 2026_

Shelfwise is a pantry and expiry-date app. It has no accounts and no server of its own. This page
explains what happens to your data.

## What stays on your phone

Everything you enter stays on your device, in the app's own storage:

- the items in your pantry, with names, quantities, prices, storage places and dates,
- your shopping list,
- your settings (language, reminder time, whether you have seen the introduction).

Shelfwise does not upload any of this. Uninstalling the app deletes it. A backup file is only made when
you ask for one, and you choose where it goes through the system share sheet.

## Camera and photos

The camera is used for two things: reading product barcodes and reading the expiry date printed on a
pack. Barcodes are read from the live camera image; no photo is saved. To read a date, the app takes
one photo, reads the text on it on the device, and deletes the photo straight away. If you choose a
photo from your gallery instead, it is only read, never changed, copied or uploaded.

Text recognition runs on the device with Google ML Kit through Google Play services. The photo and the
text found in it are not sent anywhere. Google Play services may download the recognition model the
first time it is used, and ML Kit may send Google anonymous information about the device and how
well the feature performs; see
[ML Kit's data disclosure](https://developers.google.com/ml-kit/android-data-disclosure).

## Product lookups

When you scan or type a barcode, Shelfwise asks [Open Food Facts](https://world.openfoodfacts.org),
a free product database, for that product. The request contains the barcode and the app's name and
version, and, like any internet request, your IP address. Nothing else is sent: no account, no
device identifier and nothing from your pantry. Open Food Facts' own privacy policy covers how it
handles requests: <https://world.openfoodfacts.org/privacy>. Products you have looked up are kept
on the phone so they open without a connection next time.

## Notifications and the home screen widget

Expiry reminders are local notifications scheduled on the phone. The home screen widget reads the
pantry from the app's storage on the device. Neither uses the internet.

## Crash reports

Builds of Shelfwise can be made with crash reporting through [Sentry](https://sentry.io). It is off
unless a build is configured for it. When it is on, a crash or error sends Sentry a technical report:
the error, the app version, the device model and operating system version. Reports do not include
your pantry, your shopping list, photos or personal data (the SDK runs with `sendDefaultPii` off).

## Children

Shelfwise is not directed at children and does not knowingly collect data from anyone.

## Changes

If this policy changes, the new version is published at the same address with a new date.

## Contact

Questions about this policy: open an issue at <https://github.com/mstfmert/shelfwise/issues>.
