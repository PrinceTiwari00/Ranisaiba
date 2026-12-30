# Ranisaiba

A responsive, dependency-free storefront and admin content manager that runs in the browser and deploys free with **GitHub Pages**. There is no build step, npm install, paid hosting, database, or external API required.

The store includes **10 editable clothing demo products** across four categories, with original AI-generated demo photography that can be replaced from admin. Orders, messages, coupons, customer accounts, admin credentials, reviews, and testimonials start empty; no testimonials are seeded. Brand defaults and the clothing catalog can all be edited from admin.

## Run locally

From this folder, use any static file server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. You can also open `index.html` directly in a modern browser, although a local server is recommended so `content.json` can be loaded.

## Set up your admin account

1. Open `#/login` (or select **Login / Register**).
2. On the first visit, choose **Set up your admin account** and create your own username, email, and strong password.
3. You will be taken to **Admin → Site content**.
4. Use **Site content** to edit the brand, announcement, home and about text, contact details, and images. Use **Products** and **Categories** to add your own catalog. Product galleries accept one image URL or uploaded data URL per line; uploading replaces the first image and keeps the remaining gallery entries.

The account and edits are stored in this browser's local storage. This is a static-site limitation, not a shared multi-user database. Existing admin-created catalogs are preserved when the clothing demo catalog is introduced.

## Publish free on GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages** in the GitHub repository.
3. Under **Build and deployment**, choose **GitHub Actions** as the source.
4. Push a change (or run **Actions → Deploy Ranisaiba to GitHub Pages → Run workflow**).
5. GitHub will publish at `https://<your-username>.github.io/<repository>/`.

The included `.github/workflows/pages.yml` copies only static site files into the Pages artifact. It does not install dependencies or require a paid runner add-on. Hash-based routes (`#/store`, `#/product/...`, etc.) work without server rewrites.

## Share admin-edited content through GitHub

GitHub Pages can serve files, but it cannot receive secure writes from a browser admin login. To share your edits with other visitors without paying for a backend:

1. Sign in to admin and make your text, image, category, product, and coupon changes.
2. Open **Admin → Site content → Content backup** and select **Download JSON**. The file is named `content.json`.
3. Replace the repository's `content.json` with that downloaded file and push it to GitHub. The Pages workflow will deploy it.
4. New visitors who do not have local store data will load the shared `content.json` automatically. Use **Import JSON** in another browser to apply a backup there.

This gives you a free, manual GitHub-publishing workflow. For automatic multi-user editing, real accounts, shared orders, and secure stock updates, connect a backend such as PostgreSQL/Prisma and a secure authentication/payment provider.

## Dynamic pricing and currency

All prices and store settings live in `data.js`:

- `STORE_CONFIG.baseCurrency` sets the internal currency (NPR by default).
- `STORE_CONFIG.currencies` contains display currency conversion rates and locales.
- Admin-created products contain numeric prices, compare-at prices, stock, variants, and variant price adjustments.
- `taxRate`, `shippingFee`, and `freeShippingThreshold` drive cart and checkout calculations.

The header currency selector converts prices throughout the catalog, cart, checkout, orders, and admin reports. Prices are not hardcoded in the HTML.

## Included features

- Responsive home, store, product, cart, checkout, confirmation, account, tracking, about, and contact pages
- Live search, category/price/stock/rating filters, sorting, and load more
- Persistent cart and wishlist using `localStorage`
- Variant selection, quantity limits, coupons, shipping threshold, tax, and dynamic totals
- First-admin setup, registration/login, profile/address editing, order cancellation, and real customer review submission
- Multi-image product galleries with editable image URLs/uploads and image previews
- Timestamped tracking timelines, admin order details/status notes, CSV order export, and 7/30-day revenue analytics
- Admin overview, editable website text/images, product and category management, coupon editing with usage limits, message moderation with internal notes, contact rate limiting, and user role/suspension controls
- JSON content backup/import for GitHub Pages sharing
- Mobile navigation, drawers, confirmation modals, empty states, and toast feedback

## Reset local data

Clear the `ranisaiba:store:v3` key from your browser's local storage, or use DevTools:

```js
localStorage.removeItem('ranisaiba:store:v3');
location.reload();
```

To start again from the shared GitHub content, also remove or replace the local state after deployment.

## Production note

This is intentionally a free static application. Authentication, payments, stock changes, and records are browser-local; it does not provide real payment processing or a shared multi-user database. For production, replace the local state layer with a secured backend, PostgreSQL/Prisma, HTTP-only authentication cookies, real payment verification, and server-side stock transactions.
