# Google Play Data safety answers

Answers for the Data safety form in Play Console, based on what the code does. They assume a build
**without** a Sentry DSN; see the last section for a build with crash reporting. Check them again
against [ML Kit's data disclosure](https://developers.google.com/ml-kit/android-data-disclosure)
before submitting, since that part depends on Google's SDK rather than this code.

## Overview

| Question                                                     | Answer                                                                           |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Does your app collect or share any required user data?       | Yes (through the ML Kit SDK, see below)                                          |
| Is all user data collected by your app encrypted in transit? | Yes                                                                              |
| Do you provide a way for users to request deletion?          | Not required: the app keeps no data off the device (uninstalling removes it all) |

Pantry items, the shopping list, settings, photos and backups never leave the device, so they are
neither "collected" nor "shared" in Play's sense: Play counts only data sent off the device.

The barcode lookup sends a product barcode to Open Food Facts. A barcode identifies a product, not
the user, and the request carries no identifier, so it is not user data in Play's categories.

## Data types

| Category                 | Type                | Collected | Shared | Optional | Purpose   | Source                        |
| ------------------------ | ------------------- | --------- | ------ | -------- | --------- | ----------------------------- |
| App info and performance | Diagnostics         | Yes       | No     | No       | Analytics | ML Kit (Google Play services) |
| Device or other IDs      | Device or other IDs | Yes       | No     | No       | Analytics | ML Kit (Google Play services) |

Mark the collected data as processed ephemerally: no. Google states ML Kit's data is not used to
identify users and is encrypted in transit.

Everything else: not collected. In particular location, personal info, financial info, health,
messages, photos and videos, audio, files, calendar, contacts, app activity and web browsing are
**not** collected.

## With crash reporting (a build with `EXPO_PUBLIC_SENTRY_DSN`)

Add:

| Category                 | Type        | Collected | Shared | Optional | Purpose                      |
| ------------------------ | ----------- | --------- | ------ | -------- | ---------------------------- |
| App info and performance | Crash logs  | Yes       | No     | No       | App functionality, Analytics |
| App info and performance | Diagnostics | Yes       | No     | No       | App functionality, Analytics |

Sentry acts as a service provider processing data on the developer's behalf, which Play does not
count as sharing.

## Other Play Console declarations

- **Ads:** the app contains no ads.
- **App access:** all functionality is available without an account or login.
- **Content rating:** reference app, no user-generated content shared with others, no violence,
  no gambling; expected rating "Everyone" / PEGI 3 / USK 0.
- **Target audience:** 18 and over is the simplest choice (13+ also fits); the app is not designed
  for children.
- **News app:** no. **COVID-19 contact tracing:** no. **Government app:** no.
- **Health apps declaration:** none. Nutri-Score and NOVA are shown as published by Open Food Facts;
  the app gives no medical advice.
- **Permissions** in the merged release manifest (checked with `aapt2 dump badging` on 1.0.0):
  - `CAMERA`: barcodes and expiry dates.
  - `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `VIBRATE`: expiry reminders, which
    are rescheduled after a restart.
  - `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`: Open Food Facts lookups and the offline
    message.
  - `FOREGROUND_SERVICE`, `com.google.android.c2dm.permission.RECEIVE`, the launcher badge permissions
    and `BIND_GET_INSTALL_REFERRER_SERVICE` come from libraries (expo-notifications and Google Play
    services). The app does not register for push messages and reads no install referrer.
  - Blocked in `app.json` (`android.blockedPermissions`): `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`,
    `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`. None is needed: photos and backup files are opened
    through the system file picker, and backups are written to the app's own cache before sharing.
  - No location, contacts, microphone or storage permission.
- **Privacy policy URL:** the published copy of [`docs/privacy-policy.md`](../privacy-policy.md).
