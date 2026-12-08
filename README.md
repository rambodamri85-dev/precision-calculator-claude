# محاسبه‌گر دقیق — Precision Calculator PWA

Computes `(input ÷ 1.15) × 0.90` for iPhone 7 / Safari 15.8. No dependencies, no build step.

## Architecture
- `index.html` – semantic RTL (fa) markup, iOS Home Screen meta tags.
- `styles.css` – system fonts, light/dark via CSS variables, 44px+ touch targets, safe-area insets, landscape rule.
- `app.js` – `evaluate()` (pure logic: digit normalisation, validation, exact BigInt maths) + small UI wiring.
- `service-worker.js` – pre-caches the shell; stale-while-revalidate for updates.
- `manifest.webmanifest`, `icons/` – install metadata (180/192/512 px PNG).

The formula simplifies to `x × 18 / 23`; integer BigInt arithmetic avoids floating-point error. Output is rounded half-up to 10 decimals, trailing zeros removed.

## Run locally
```
cd precision-calc
python3 -m http.server 8080
```
Open http://localhost:8080. The service worker only registers on HTTPS or localhost, so offline mode needs the hosted version on the phone.

## Deploy (free HTTPS)
- **Netlify Drop:** drag the `precision-calc` folder onto app.netlify.com/drop; you get an https URL.
- **GitHub Pages:** push the files to a repo, then Settings → Pages → deploy from the `main` branch (root). URL: `https://<user>.github.io/<repo>/`.
All paths are relative, so sub-folder hosting works.

## Add to iPhone 7 Home Screen
1. Open the https URL in **Safari** and let it load once (this fills the offline cache).
2. Tap Share → **Add to Home Screen** → Add.
3. Launch from the new icon; it opens full-screen and works offline.

## Updating
Change files, bump `CACHE` in `service-worker.js` (e.g. `calc-v2`), redeploy. Open the app twice to pick up the update.

## Limitations
- iOS has no install prompt; installation is manual (above).
- BigInt needs iOS 14+ (fine for the iPhone 7's iOS 15.8).
- A home-screen app has storage separate from Safari; iOS may purge caches of rarely used web apps, so reopen it online occasionally.
- A comma is read as a decimal separator ("1,5" = 1.5), not as thousands grouping.
- Not tested on a physical iPhone.
