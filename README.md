# Ranisaiba

A responsive, dependency-free storefront and admin content manager that runs in the browser and deploys free with **GitHub Pages**. There is no build step, npm install, paid hosting, database, or external API required.

The store includes **10 editable clothing demo products** across four categories, with enhanced local product photography that can be replaced from admin. Demo prices for this collection range from **NPR 4,000 to NPR 5,000**. No administrator is provisioned in advance: open **Admin setup** at `#/admin-setup` to create the first administrator and choose your own password. Once an administrator exists in the browser's saved state, setup becomes unavailable. The password is hashed before it is saved in browser local storage. Public customer registration at `#/register` always creates **CUSTOMER** accounts. Orders, messages, coupons, additional customer accounts, reviews, and testimonials start empty. Brand defaults and the clothing catalog can all be edited from admin.

## Run locally

From this folder, create a public-only local serving directory and start a static file server:

```bash
mkdir -p _site
cp index.html styles.css app.js data.js content.json _site/
cp -R assets _site/
python3 -m http.server 8000 --directory _site
```

Then open `http://localhost:8000`. Serving `_site` rather than the repository root keeps local credential files and other non-site files out of the web server. Re-run the copy commands after editing files. You can open `index.html` directly for storefront browsing, but admin setup, login, and new password storage require localhost or HTTPS.

## Admin access

1. Open `#/admin-setup` (or `#/login` when no administrator exists) and enter your name, username, email, and a password of your choice.
2. Submit **Create admin account**. The new administrator is saved in this browser and you are taken to the admin panel. After that, the setup form is hidden and additional admin creation through this flow is blocked; use **Login** instead.
3. Use **Settings** to edit the brand name, tagline, contact details, display currency, tax rate, shipping fee, and free-shipping threshold. Use **Site content** for the announcement, home and about text, contact page text, images, and categories. Use **Products** to add your own catalog. Product galleries accept one image URL or uploaded data URL per line; uploading replaces the first image and keeps the remaining gallery entries.
4. You can change the password later under **Account → Profile → Change password**.

**First-admin setup warning:** while no administrator exists in a browser's saved state, `#/admin-setup` lets anyone with access to that page create an administrator in that browser. Once an admin exists, the form is hidden and submissions are rejected. For a shared or production site, use a secured backend instead of browser-local admin accounts.

Public **Sign up** at `#/register` always creates a **CUSTOMER** account, even if a role value is supplied. Customer registration does not create an administrator.

The account, edits, and Settings values are stored in this browser's local storage. This is a static-site limitation, not a shared multi-user database. Existing admin-created catalogs are preserved when the clothing demo catalog is introduced.

## Publish free on GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages** in the GitHub repository.
3. Under **Build and deployment**, choose **GitHub Actions** as the source.
4. Push a change (or run **Actions → Deploy Ranisaiba to GitHub Pages → Run workflow**).
5. GitHub will publish at `https://<your-username>.github.io/<repository>/`.

The included `.github/workflows/pages.yml` copies only static site files into the Pages artifact. It does not install dependencies or require a paid runner add-on. Hash-based routes (`#/store`, `#/product/...`, etc.) work without server rewrites.

## Share admin-edited content through GitHub

GitHub Pages can serve files, but it cannot receive secure writes from a browser admin login. To share your edits with other visitors without paying for a backend:

1. Sign in to admin and make your text, image, category, product, coupon, and Settings changes.
2. Open **Admin → Site content → Content backup** and select **Download JSON**. The file is named `content.json` and includes store Settings.
3. Replace the repository's `content.json` with that downloaded file and push it to GitHub. The Pages workflow will deploy it.
4. New visitors who do not have local store data will load the shared `content.json` automatically. Use **Import JSON** in another browser to apply a backup there.

This gives you a free, manual GitHub-publishing workflow. For automatic multi-user editing, real accounts, shared orders, and secure stock updates, connect a backend such as PostgreSQL/Prisma and a secure authentication/payment provider.

## Dynamic pricing and currency

Default prices and commerce settings live in `data.js`:

- `STORE_CONFIG.baseCurrency` sets the internal currency (NPR by default).
- `STORE_CONFIG.currencies` contains display currency conversion rates and locales.
- `DEFAULT_SETTINGS` provides the initial display currency, `taxRate`, `shippingFee`, and `freeShippingThreshold`.
- Admin-created products contain numeric prices, compare-at prices, stock, variants, and variant price adjustments.
- **Admin → Settings** saves browser-local overrides for the display currency, tax rate, shipping fee, and free-shipping threshold. These values drive cart and checkout calculations.

The header currency selector and Settings page convert prices throughout the catalog, cart, checkout, orders, and admin reports. Prices are not hardcoded in the HTML. Settings changes affect new calculations; existing orders retain their recorded totals.

## Included features

- Responsive home, store, product, cart, checkout, confirmation, account, tracking, about, and contact pages
- Live search, category/price/stock/rating filters, sorting, and load more
- Persistent cart and wishlist using `localStorage`
- Variant selection, quantity limits, coupons, shipping threshold, tax, and dynamic totals
- First-admin setup with user-chosen, hashed passwords, customer-only public registration, login, profile/address editing, order cancellation, and real customer review submission
- Multi-image product galleries with editable image URLs/uploads and image previews
- Timestamped tracking timelines, admin order details/status notes, CSV order export, and 7/30-day revenue analytics
- Admin overview, editable website text/images, product and category management, coupon editing with usage limits, message moderation with internal notes, contact rate limiting, and user role/suspension controls
- Admin Settings for store profile, display currency, tax, shipping fee, and free-shipping threshold
- JSON content and settings backup/import for GitHub Pages sharing
- Mobile navigation, drawers, confirmation modals, empty states, and toast feedback

## Reset local data

Clear the `ranisaiba:store:v3` key from your browser's local storage, or use DevTools:

```js
localStorage.removeItem('ranisaiba:store:v3');
location.reload();
```

To start again from the shared GitHub content, also remove or replace the local state after deployment. A fresh local state starts without an administrator, so use **Admin setup** to create your own.

## Production note

This is intentionally a free static application. Authentication, payments, stock changes, and records are browser-local; it does not provide real payment processing or a shared multi-user database. For production, replace the local state layer with a secured backend, PostgreSQL/Prisma, HTTP-only authentication cookies, real payment verification, and server-side stock transactions.
