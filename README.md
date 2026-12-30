# Ranisaiba

A responsive, dependency-free storefront and admin content manager that runs in the browser and deploys free with **GitHub Pages**. There is no build step, npm install, paid hosting, database, or external API required.

The store includes **10 editable clothing demo products** across four categories, with enhanced local product photography that can be replaced from admin. Demo prices for this collection range from **NPR 4,000 to NPR 5,000**. One administrator (`admin`) is provisioned with a generated temporary password. The plaintext credential is kept in the ignored `.admin-credentials` file in this workspace; only its hash is stored in `data.js`, and the credential file is not deployed. Public registration creates only **CUSTOMER** accounts. Orders, messages, coupons, additional customer accounts, reviews, and testimonials start empty. Brand defaults and the clothing catalog can all be edited from admin.

## Run locally

From this folder, create a public-only local serving directory and start a static file server:

```bash
mkdir -p _site
cp index.html styles.css app.js data.js content.json _site/
cp -R assets _site/
python3 -m http.server 8000 --directory _site
```

Then open `http://localhost:8000`. Serving `_site` rather than the repository root keeps `.admin-credentials` and other local files out of the web server. Re-run the copy commands after editing files. You can open `index.html` directly for storefront browsing, but admin login and new password storage require localhost or HTTPS.

## Admin access

1. In this workspace, read `.admin-credentials` for the generated username and temporary password. The file is ignored by Git and is not included in the Pages deployment.
2. Open `#/login` and sign in as `admin` with that temporary password.
3. Change the password under **Account → Profile → Change password** after your first login.
4. Use **Site content** to edit the brand, announcement, home and about text, contact details, and images. Use **Products** and **Categories** to add your own catalog. Product galleries accept one image URL or uploaded data URL per line; uploading replaces the first image and keeps the remaining gallery entries.

Public **Sign up** at `#/register` always creates a **CUSTOMER** account, even if a role value is supplied. The login form only authenticates existing accounts and cannot create an administrator.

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
- Single provisioned admin with a hashed temporary credential, customer-only public registration, login, profile/address editing, order cancellation, and real customer review submission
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

To start again from the shared GitHub content, also remove or replace the local state after deployment. A fresh local state recreates the provisioned admin; use the temporary credential in `.admin-credentials`.

## Production note

This is intentionally a free static application. Authentication, payments, stock changes, and records are browser-local; it does not provide real payment processing or a shared multi-user database. For production, replace the local state layer with a secured backend, PostgreSQL/Prisma, HTTP-only authentication cookies, real payment verification, and server-side stock transactions.
