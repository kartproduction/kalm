# Kalm 🌿

Minimalist mindfulness and Himalayan sanctuary: breathe, meditate, listen to mountain sounds, sleep, learn and write a short journal. English and Nepali.
Everything runs on your device.

The Home screen and the Nepali calendar pop-up show today's **Bikram Sambat date** and the **lunar day** (Shukla or Krishna Paksha and the tithi). Both are calculated on your device. The lunar day is approximate and can differ by a day from a printed patro.

**Official source (the only one):** this repository, https://github.com/kartproduction/kalm, and the website https://kartproduction.github.io/kalm/. Copies elsewhere are not from Kart Production.

## Get it

| Where | How |
|---|---|
| **Web** | https://kartproduction.github.io/kalm/ . Open it, then use **Install from this browser** (or your browser's install button) to add it like an app. |
| **Android** | [Download Kalm.apk](https://github.com/kartproduction/kalm/releases/latest/download/Kalm.apk), open it and allow "install unknown apps" when asked. |
| **Windows** | [Download Kalm-Windows.exe](https://github.com/kartproduction/kalm/releases/latest/download/Kalm-Windows.exe) and double-click it. Windows may say "unknown publisher": choose **More info**, then **Run anyway**. |

The same two download buttons are on the app's Home screen (they hide themselves inside the apps).

## How it is built

Every push to `main` runs **Actions → Build Kalm** (you can also run it by hand). It has three jobs:

1. **web** publishes the website to GitHub Pages.
2. **apk** builds the Android app with Capacitor and publishes `Kalm.apk` to the **latest** release.
3. **windows** builds the Windows app with Electron and adds `Kalm-Windows.exe` to the same release.

During the build, `scripts/build-css.py` compiles the styles into `tailwind.css`, so the apps do not load the Tailwind development script. `scripts/localize.py` then downloads the fonts into the app, so the Android and Windows apps work without internet. If either step fails, the app still works online.

One-time setup:

- **Settings → Pages → Source: GitHub Actions.**
- **Signed APK (recommended):** add the repository secrets `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD` and `KEY_ALIAS`. Without them the workflow publishes a debug-signed APK, and Android will not update an app over one signed with a different key.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app |
| `sw.js`, `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png` | Offline cache and install-to-home-screen files |
| `features.js` | History, backup, mixes, reminder, keep-awake, background play, voice, festivals |
| `voice/` | AI voice guidance in English and Nepali (see `voice/CREDITS.txt`) |
| `sounds/` | Optional recordings (see `sounds/README.txt`) |
| `assets/` | Source images for the Android launcher icon |
| `capacitor.config.json`, `package.json`, `patch_android.py` | Android build |
| `desktop/` | Windows app (Electron) |
| `scripts/build-css.py`, `scripts/localize.py` | Compile the styles and save the fonts for offline use |
| `.github/workflows/build.yml` | The build |

## Festival dates

The list is `FESTIVALS` in `features.js`. Dates marked `true` are expected dates: check them when the official BS 2084 calendar is published, and add new ones before November 2027.

## When you change the app

After editing `index.html` or any other app file, raise the cache version at the top of `sw.js` (for example `kalm-v12` to `kalm-v13`), so people who already opened the web app get the new files.

The Bikram Sambat month lengths (BS 2000 to 2088, to April 2032) are in `BS_DATA` inside `index.html`. They come from the Kalendar by Kasign calendar data. After BS 2088 the date shows blank until more years are added.
