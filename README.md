# Kalm 🌿

Offline meditation, breathing and sleep-sound app. All audio is generated on-device; no internet needed.
Works as a web app (installable from the browser) and as an Android app. English and Nepali.

## Get it

- **Web app:** `https://kartproduction.github.io/kalm/` (once GitHub Pages is on, see below).
- **Android:** open **Releases → Kalm APK**, download `Kalm.apk` and install it (allow unknown sources). The release is replaced by every new build, so it is always the latest.
  Daily reminders and background audio work in the Android app only.

## How it is built

Every push to `main` runs **Actions → Build Kalm**. You can also run it by hand (**Run workflow**).
It has two jobs:

1. **web** publishes the app to GitHub Pages.
2. **apk** builds the Android app with Capacitor and publishes `Kalm.apk` to Releases. It is also kept as the **Kalm-apk** artifact of the run. The version name is `1.0.<run number>`.

One-time setup:

- **Settings → Pages → Source: GitHub Actions.**
- **Signed APK (recommended):** add these repository secrets (Settings → Secrets and variables → Actions): `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`.
  Without them the workflow publishes a debug-signed APK. Android will not install an update over an app signed with a different key, so always keep using the same keystore once you start.

## Files

| File | What it is |
|---|---|
| `index.html`, `features.js`, `native.js`, `alive.js`, `himalaya.js`, `nepali.js` | The app |
| `sw.js`, `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png` | Offline cache and install-to-home-screen files |
| `sounds/` | Your own recordings (see below) |
| `assets/` | Source images for the Android launcher icon |
| `capacitor.config.json`, `package.json`, `patch_android.py` | Android build settings |
| `.github/workflows/build.yml` | The build |

## Add your own sounds

1. Put loops (1–2 MB each, `.mp3` or `.ogg`) in `sounds/`. Only use audio you have the right to use.
2. List them in `sounds/list.json`, for example:
   `[{"id":"rainreal","name":"Real rain","emoji":"🌧️","file":"rain-real.mp3"}]`
3. Raise the version in `sw.js` (for example `kalm-v10` to `kalm-v11`).

They appear in the Sleep mixer and in Meditate sounds, and work offline.

## When you change the app

After editing any app file, raise the cache version at the top of `sw.js`. Otherwise people who already opened the web app may keep seeing the old files until the next visit.
