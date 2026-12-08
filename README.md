# My Order Tracker – Version 13

Sports Samaan PWA with order management, shipping labels, business reports, courier notes, Google review tracking, daily business motivation, and a new Ahmedabad/Gujarat marathon & running-events section.

## Marathon events section
Includes a dated snapshot checked on 28 November 2026, with event links for News18 Amdavad Run, Sanand Half Marathon, Neat Everyday 10km Run, SBI Green Marathon Ahmedabad, KD Amdavad Marathon, and Ahmedabad Half Marathon. The app also links to the live Ahmedabad race calendar. Event dates, fees, venues and registration status can change; users should confirm details with organisers. The static event list itself does not automatically refresh.

## Publish
Upload all files in this folder to the root of the existing GitHub Pages repository, replacing previous versions. The existing local order-storage key is retained. Export a CSV backup before updating as a precaution.

## Local data
Orders, review records, courier notes and settings are stored in this browser on this device. Clearing browser website data can erase them.


## Version 14 update
- Mobile number on the shipping label now keeps the same base font size as the printed MOBILE NO. label.
- Automatic text shrinking remains enabled for name and address fields, but is disabled for the mobile number. The mobile value has a slightly wider field to help fit a standard 10-digit Indian mobile number.
- Service worker cache version updated so the new files refresh after deployment.


## Version 15 label typography correction
- Address text no longer shrinks to fit a single line. It wraps onto additional lines at the same fixed bold font size.
- Following address rows and mobile number move down to make room for wrapped address text.
- PDF label rendering also wraps long text without reducing font size.
- Service-worker cache version bumped to force the updated app assets to refresh.


## Version 16 – address continuation alignment
- Address first line begins after the ADDRESS label.
- Wrapped continuation lines begin at the left edge of the address writing area, matching the supplied reference screenshot.
- Address font size remains fixed; it is not reduced to fit.
- PDF rendering uses the same hanging-indent alignment.
- Service-worker cache name updated to load the new version.


Version 17 correction: mobile field extraction now matches the longest label first and strips duplicated MOBILE NO / PHONE labels, retaining only the phone digits for the printed value. The static template supplies the MOBILE NO label once.
\n\nVersion 18: address components flow together in one wrapping block. Continuation lines align to the left writing edge; font size is not reduced. Mobile row moves down based on wrapped address height.\n
## Version 20 – iPhone Home Screen app

### Install on iPhone
1. Upload all files in this folder to the GitHub Pages repository (including the new `apple-touch-icon.png`, `icon-512.png` and `icon-maskable-512.png`).
2. In **Safari** on the iPhone, open the app and tap **Export CSV** to save a backup of your orders.
3. Tap the **Share** button, then **Add to Home Screen**, then **Add**. The Sports Samaan icon appears on the Home Screen.
4. Open the app from that icon, go to **Orders → Import CSV** and pick the CSV from step 2.

The installed app keeps its own data, separate from Safari, which is why step 2 and step 4 are needed. Review records, courier notes and settings are not in the CSV and must be entered again.

### What changed
- Sports Samaan logo icon for the Home Screen, plus full app name and icons in the manifest.
- Install instructions appear on the Home tab in iPhone Safari (hidden inside the installed app; can be dismissed).
- **Import CSV** (Orders tab and Reports → Export): adds orders from a CSV exported by this app. Orders whose Order ID is already in the app are skipped, so importing twice is safe.
- On iPhone, the label PDF and CSV export open the share sheet (Save to Files, Print, WhatsApp, Mail…). **Print label** in the installed app opens the same share sheet, which has a Print option.
- The app asks the browser to keep its stored data instead of clearing it when the phone is low on space.
- Updates: the service worker now loads the latest page whenever the phone is online and only uses the saved copy offline, so new uploads show on the next open without clearing Safari data.

### Landing screen redesign
- Simple light design (dark in dark mode) that fits on one iPhone screen, including the iPhone SE.
- Shows pending orders and this month's sales, three shortcuts (New shipping label, Orders, Reports) and the daily thought.
- The old feature tiles, which looked tappable but did nothing, are replaced by working shortcuts.

## Version 21 – shared database for the team
- Orders, review records, courier notes and settings can be stored in one shared Supabase (PostgreSQL) database, so 2–5 people use the same data. Each person signs in with their own email and password; only emails on the team list can see data.
- Setup steps: see `SETUP-SUPABASE.md`. Tables and security rules: `supabase/schema.sql`. Connection: `config.js`.
- Changes by one person appear on the other phones automatically. Each order records who created it and who changed it last.
- Offline, the app shows the last downloaded copy; saving needs internet.
- A one-time **Upload to shared database** card moves data saved on a phone by earlier versions.
- With `config.js` left empty the app works as before, with data on the phone only.
- New files: `config.js`, `cloud.js`, `vendor/supabase-js-2.120.0.js` (Supabase library, kept local so the app starts offline), `supabase/schema.sql`, `SETUP-SUPABASE.md`.

## Version 22 – edit and delete orders
- **View** on any order opens Order details: change the status, **Edit order** (every field from the label form, plus the order date) or **Delete order**.
- Delete asks for confirmation and names the customer, Order ID and amount. With the shared database it removes the order for the whole team.
- Order ID and the "added by" details never change when editing; the database records who changed the order last.
- Edits and deletes need internet when using the shared database; if offline, nothing changes and the app says so.

## Version 23 – automatic courier checker
- Enter From PIN (pickup, shared with the team) and To PIN (customer). As soon as the To PIN has 6 digits, the app shows the area name (India Post, free public service) and every courier's status for that PIN: Delivers, Doesn't deliver, Unconfirmed, Nearby only, or Not checked.
- Status comes from checks the team saved (shared database). The newest check for a courier and PIN wins.
- Tap **✓ Delivers** or **✕ Doesn't** on a courier to record a result in one tap; **Website ↗** opens the courier's site for a manual check. "Add a detailed note" keeps the old full form.
- "Nearby only" means the courier delivered to another PIN with the same first 3 digits; confirm before booking.
- The regional couriers have no public lookup service, so a PIN nobody has checked yet still needs a manual check once.
