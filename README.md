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
