# BillSnap

Beautiful invoices for freelancers in 60 seconds. GST/VAT ready, no signup.

Live: https://relyweb.github.io/billsnap/

Static site: `index.html` + `app.js`. No build, no npm. Data lives in the browser's localStorage. PDF = browser print → "Save as PDF".

## Free vs Pro
- **Free:** from/to, invoice # and dates, line items, tax % (editable label), discount, 6 currencies, notes, live preview, PDF, autosave. Shows a "Made with BillSnap" footer.
- **Pro ($6/mo or $39/yr):** logo, no footer, saved clients, auto-incrementing numbers, invoice history with paid/unpaid, CGST/SGST split, 3 templates.

## Lemon Squeezy setup
1. Create a store at lemonsqueezy.com.
2. New product "BillSnap Pro" with two variants: $6/month subscription and $39/year subscription.
3. In the product, enable **License keys** (Generate license keys = on; activation limit e.g. 5; length of license = matches subscription).
4. Copy the product's checkout/share URL (`https://YOURSTORE.lemonsqueezy.com/buy/...`).
5. Paste it into `CONFIG.checkoutUrl` at the top of `app.js`.
6. Buyers receive a license key by email and paste it into "Have a license key?". The app POSTs `license_key=<key>` (form-encoded) to `https://api.lemonsqueezy.com/v1/licenses/validate`; if `valid === true` Pro unlocks and the key is stored in localStorage.

Note: this is a client-side check, so it's honour-system grade. Fine for a $6 tool; move validation server-side if piracy ever matters.

## Deploy (GitHub Pages)
```
gh api -X POST repos/relyweb/billsnap/pages -f 'source[branch]=main' -f 'source[path]=/'
```
Or: repo Settings → Pages → Deploy from branch → `main` / root. Pushes to `main` redeploy automatically.

## Local
Open `index.html` in a browser, or `python3 -m http.server`.

## Required: lock licenses to your store
In `app.js` set `CONFIG.storeId` to your Lemon Squeezy store ID (Settings → Stores, numeric). Until it's set, a valid license key from *any* Lemon Squeezy store unlocks Pro.
Stored keys are re-checked weekly, so a cancelled or expired subscription loses Pro automatically.
