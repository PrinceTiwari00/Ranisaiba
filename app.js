/* Ranisaiba static storefront. No framework, build step, or backend required. */
(function () {
  "use strict";

  const D = window.RanisaibaData;
  if (!D) {
    document.getElementById("app").innerHTML = '<div class="empty-state container"><h1>Unable to load the store</h1><p>Please refresh the page and try again.</p></div>';
    return;
  }

  const CONFIG = D.STORE_CONFIG;
  const STORAGE_KEY = "ranisaiba:store:v3";
  const app = document.getElementById("app");
  const header = document.getElementById("site-header");
  const footer = document.getElementById("site-footer");
  const drawer = document.getElementById("cart-drawer");
  const overlay = document.getElementById("drawer-overlay");
  const modalRoot = document.getElementById("modal-root");
  let hasLocalState = false;
  let state = loadState();
  let pendingConfirmation = null;
  let productQuantity = 1;
  let selectedGallery = 0;
  let currentProductSlug = "";
  let selectedMessageId = state.selectedMessageId || "";

  function loadState() {
    const initial = D.createInitialState();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") {
        hasLocalState = true;
        const merged = { ...initial, ...saved };
        // Keep an existing catalog exactly as the admin left it, including an
        // intentionally empty array. Demo products are only used for new or
        // incomplete saved states, never to overwrite a cleared catalog.
        merged.products = (Array.isArray(saved.products) ? saved.products : initial.products).map(normalizeProduct);
        merged.categories = Array.isArray(saved.categories) ? saved.categories : initial.categories;
        merged.version = 4;
        merged.orders = (Array.isArray(saved.orders) ? saved.orders : initial.orders).map(normalizeOrder);
        merged.users = Array.isArray(saved.users) ? saved.users : initial.users;
        merged.coupons = Array.isArray(saved.coupons) ? saved.coupons : initial.coupons;
        merged.messages = Array.isArray(saved.messages) ? saved.messages : initial.messages;
        merged.reviews = Array.isArray(saved.reviews) ? saved.reviews : initial.reviews;
        merged.cart = Array.isArray(saved.cart) ? saved.cart : [];
        merged.wishlist = Array.isArray(saved.wishlist) ? saved.wishlist : [];
        merged.contactTimes = Array.isArray(saved.contactTimes) ? saved.contactTimes : [];
        merged.storeFilters = saved.storeFilters || { category: "", min: "", max: "", inStock: false, rating: 0, sort: "featured" };
        merged.currency = CONFIG.currencies[saved.currency] ? saved.currency : CONFIG.baseCurrency;
        merged.settings = normalizeSettings({ ...initial.settings, ...(saved.settings || {}), currency: merged.currency });
        merged.siteContent = { ...initial.siteContent, ...(saved.siteContent || {}) };
        return merged;
      }
    } catch (error) {
      // A blocked or malformed localStorage should never prevent browsing.
    }
    initial.currency = CONFIG.baseCurrency;
    initial.storeFilters = { category: "", min: "", max: "", inStock: false, rating: 0, sort: "featured" };
    return initial;
  }

  function normalizeProduct(product) {
    const copy = { ...(product || {}) };
    copy.images = Array.isArray(copy.images) ? copy.images.filter(Boolean) : [copy.image || 'assets/placeholder.svg'];
    if (!copy.images.length) copy.images = ['assets/placeholder.svg'];
    copy.variants = Array.isArray(copy.variants) && copy.variants.length ? copy.variants : ['Default'];
    copy.variantAdjustments = copy.variantAdjustments && typeof copy.variantAdjustments === 'object' ? copy.variantAdjustments : {};
    copy.specifications = copy.specifications && typeof copy.specifications === 'object' ? copy.specifications : {};
    copy.price = Number(copy.price) || 0;
    copy.stock = Number(copy.stock) || 0;
    return copy;
  }

  function normalizeOrder(order) {
    const copy = { ...(order || {}) };
    copy.items = Array.isArray(copy.items) ? copy.items : [];
    copy.shippingAddress = copy.shippingAddress && typeof copy.shippingAddress === 'object' ? copy.shippingAddress : {};
    copy.statusHistory = Array.isArray(copy.statusHistory) ? copy.statusHistory : [];
    copy.status = copy.status || 'PLACED';
    copy.trackingId = copy.trackingId || copy.id || '';
    ['subtotal', 'discount', 'shippingFee', 'tax', 'total'].forEach(function (key) { copy[key] = Number(copy[key]) || 0; });
    return copy;
  }

  function saveState() {
    hasLocalState = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* storage is optional for the static site */ }
  }

  function loadSharedContent() {
    if (window.location.protocol === 'file:' || hasLocalState) return;
    return fetch('content.json', { cache: 'no-store' })
      .then(function (response) { if (!response.ok) throw new Error('No shared content'); return response.json(); })
      .then(function (backup) {
        if (hasLocalState || !backup || typeof backup !== 'object' || !backup.siteContent) return;
        state.siteContent = { ...content(), ...backup.siteContent };
        if (backup.settings && typeof backup.settings === 'object') {
          state.settings = normalizeSettings({ ...getStoreSettings(), ...backup.settings });
          state.currency = state.settings.currency;
        }
        if (Array.isArray(backup.categories)) state.categories = backup.categories;
        if (Array.isArray(backup.products)) state.products = backup.products.map(normalizeProduct);
        if (Array.isArray(backup.coupons)) state.coupons = backup.coupons;
        saveState();
        renderRoute(true);
      })
      .catch(function () { /* The editable local defaults work without content.json. */ });
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  const ICON_PATHS = {
    leaf: '<path d="M20 4C11 4 5 8 5 15c0 3 2 5 5 5 7 0 10-7 10-16Z"/><path d="M4 21c3-6 7-9 13-12"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    bag: '<path d="M6 8h12l1 13H5L6 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3-7 8-7s8 3 8 7"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2-5 6-5s6 2 6 5"/><path d="M16 5a3 3 0 0 1 0 6M17 14c3 0 5 2 5 5"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    truck: '<path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/>',
    headphones: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><path d="M4 14h3v6H5a1 1 0 0 1-1-1v-5ZM20 14h-3v6h2a1 1 0 0 0 1-1v-5Z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4L3 10m0-5v5h5M4 13a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/>',
    star: '<path d="m12 2.8 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-3-5.6 3 1-6.2L3 9.4l6.2-.9L12 2.8Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    package: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5v9l-9 5-9-5V8Z"/><path d="M12 13v9"/>',
    mapPin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    facebook: '<path d="M14 8h3V4h-3c-3 0-5 2-5 5v3H6v4h3v6h4v-6h3l1-4h-4V9c0-.6.4-1 1-1Z"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    logout: '<path d="M10 17l5-5-5-5M15 12H3M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/>',
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    box: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5v9l-9 5-9-5V8Z"/>',
    clipboard: '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
    message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z"/><path d="M8 9h8M8 13h5"/>',
    tag: '<path d="M20 13 13 20l-9-9V4h7l9 9Z"/><circle cx="8.5" cy="8.5" r="1"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="m3 3 18 18M10.5 10.5a2 2 0 0 0 3 3M9.9 5.2A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 4M6.6 6.6C3.7 8.5 2 12 2 12s3.5 7 10 7a10 10 0 0 0 5.4-1.6"/>',
    creditCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    wallet: '<path d="M3 6a3 3 0 0 1 3-3h12v4H6a3 3 0 0 0 0 6h15v7H6a3 3 0 0 1-3-3V6Z"/><path d="M16 10h5v6h-5a3 3 0 0 1 0-6Z"/>',
    banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10h.01M18 14h.01"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5Z"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M5 21h14"/>',
    home: '<path d="m3 11 9-8 9 8v10h-6v-6H9v6H3V11Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>'
  };

  function icon(name, className) {
    const path = ICON_PATHS[name] || ICON_PATHS.info;
    const filled = name === "star" || name === "heart";
    return '<svg class="' + (className || "") + '" viewBox="0 0 24 24" fill="' + (filled ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function logo() {
    const brand = content().brandName || 'Ranisaiba';
    return '<a class="logo" href="#/" aria-label="' + escapeHtml(brand) + ' home"><span class="logo-mark">' + icon("leaf") + '</span><span class="logo-word">' + escapeHtml(brand) + '<span>.</span></span></a>';
  }

  function formatMoney(baseAmount) {
    const currency = CONFIG.currencies[state.currency] ? state.currency : CONFIG.baseCurrency;
    const settings = CONFIG.currencies[currency];
    const value = (Number(baseAmount) || 0) * settings.rate;
    const digits = currency === "NPR" || currency === "INR" ? 0 : 2;
    try {
      return new Intl.NumberFormat(settings.locale, {
        style: "currency", currency: currency,
        minimumFractionDigits: digits, maximumFractionDigits: digits
      }).format(value);
    } catch (error) {
      return currency + " " + value.toFixed(digits);
    }
  }

  function displayAmount(baseAmount) {
    const settings = CONFIG.currencies[state.currency] || CONFIG.currencies[CONFIG.baseCurrency];
    return D.roundMoney((Number(baseAmount) || 0) * settings.rate);
  }

  function baseAmount(displayValue) {
    const settings = CONFIG.currencies[state.currency] || CONFIG.currencies[CONFIG.baseCurrency];
    return (Number(displayValue) || 0) / settings.rate;
  }

  function formatDate(value, includeTime) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", includeTime
      ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }
      : { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  function statusLabel(status) {
    return String(status || "").toLowerCase().replace(/_/g, " ").replace(/\b\w/g, function (letter) { return letter.toUpperCase(); });
  }

  function statusBadge(status) {
    const key = String(status || "").toLowerCase();
    return '<span class="status-badge status-' + escapeHtml(key) + '">' + escapeHtml(statusLabel(status)) + '</span>';
  }

  function ratingStars(rating, count) {
    return '<span class="rating">' + icon("star") + '<strong>' + Number(rating || 0).toFixed(1) + '</strong>' + (count != null ? '<span>(' + count + ')</span>' : '') + '</span>';
  }

  function getUser() {
    if (!state.user) return null;
    return state.users.find(function (user) { return user.id === state.user.id; }) || state.user;
  }

  function hasAdminAccess() {
    const user = getUser();
    return Boolean(user && user.role === 'ADMIN' && !user.isSuspended && !user.requiresPasswordSetup && (user.password || user.passwordHash));
  }

  function content() {
    return { ...D.DEFAULT_CONTENT, ...(state.siteContent || {}) };
  }

  function normalizeSettings(settings) {
    const source = settings && typeof settings === 'object' ? settings : {};
    const normalized = {
      currency: CONFIG.currencies[source.currency] ? source.currency : CONFIG.baseCurrency,
      taxRate: CONFIG.taxRate,
      shippingFee: CONFIG.shippingFee,
      freeShippingThreshold: CONFIG.freeShippingThreshold
    };
    ['taxRate', 'shippingFee', 'freeShippingThreshold'].forEach(function (key) {
      const value = Number(source[key]);
      if (Number.isFinite(value) && value >= 0 && (key !== 'taxRate' || value <= 1)) normalized[key] = value;
    });
    return normalized;
  }

  function getStoreSettings() {
    const settings = normalizeSettings(state.settings);
    settings.currency = CONFIG.currencies[state.currency] ? state.currency : settings.currency;
    return settings;
  }

  function publicUser(user) {
    if (!user) return null;
    const copy = { ...user };
    delete copy.password;
    delete copy.passwordHash;
    return copy;
  }

  function hashPassword(password) {
    const cryptoObject = window.crypto;
    const Encoder = window.TextEncoder || (typeof TextEncoder !== 'undefined' ? TextEncoder : null);
    if (!cryptoObject || !cryptoObject.subtle || !Encoder) return Promise.resolve(null);
    return cryptoObject.subtle.digest('SHA-256', new Encoder().encode(password)).then(function (buffer) {
      return Array.from(new Uint8Array(buffer)).map(function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
    });
  }

  async function verifyPassword(user, password) {
    if (user.passwordHash) {
      const hash = await hashPassword(password);
      return { match: Boolean(hash && hash === user.passwordHash), unavailable: !hash };
    }
    return { match: Boolean(user.password) && user.password === password, unavailable: false };
  }

  async function makePasswordFields(password) {
    try {
      const hash = await hashPassword(password);
      return hash ? { password: '', passwordHash: hash } : null;
    } catch (error) {
      return null;
    }
  }

  function getProducts() { return state.products || []; }
  function getProduct(id) { return getProducts().find(function (product) { return product.id === id; }); }
  function getProductBySlug(slug) { return getProducts().find(function (product) { return product.slug === slug; }); }
  function getCategoryCount(category) { return getProducts().filter(function (product) { return product.category === category && product.isActive !== false; }).length; }

  function productPrice(product, variant) {
    const adjustment = product.variantAdjustments && variant ? Number(product.variantAdjustments[variant] || 0) : 0;
    return D.roundMoney(Number(product.price) + adjustment);
  }

  function reviewsForProduct(productId) {
    return state.reviews.filter(function (review) { return review.productId === productId; });
  }

  function calculateAverageRating(reviews) {
    return reviews.length ? reviews.reduce(function (sum, review) { return sum + (Number(review.rating) || 0); }, 0) / reviews.length : 0;
  }

  function stockBadge(product) {
    if (product.stock <= 0) return '<span class="badge badge-out">Out of stock</span>';
    if (product.stock <= 5) return '<span class="badge badge-low">Only ' + product.stock + ' left</span>';
    return '<span class="badge badge-stock">In stock</span>';
  }

  function stockNote(product) {
    if (product.stock <= 0) return '<p class="stock-note out">Currently out of stock</p>';
    if (product.stock <= 5) return '<p class="stock-note low">Only ' + product.stock + ' left — order soon</p>';
    return '<p class="stock-note">In stock and ready to ship</p>';
  }

  function getCartItems() {
    return (state.cart || []).map(function (line) {
      const product = getProduct(line.productId);
      if (!product) return null;
      return {
        productId: product.id,
        productName: product.name,
        slug: product.slug,
        image: product.images[0],
        unitPrice: productPrice(product, line.variant),
        quantity: Math.max(1, Number(line.quantity) || 1),
        variant: line.variant || product.variants[0]
      };
    }).filter(Boolean);
  }

  function cartCount() {
    return (state.cart || []).reduce(function (sum, line) { return sum + (Number(line.quantity) || 0); }, 0);
  }

  function validateCoupon(code, subtotal) {
    const normalized = String(code || "").trim().toUpperCase();
    if (!normalized) return { coupon: null, error: "" };
    const coupon = state.coupons.find(function (entry) { return entry.code.toUpperCase() === normalized; });
    if (!coupon) return { coupon: null, error: "That coupon code is not recognized." };
    if (!coupon.isActive) return { coupon: null, error: "This coupon is no longer active." };
    if (coupon.expiresAt && new Date(coupon.expiresAt + "T23:59:59") < new Date()) return { coupon: null, error: "This coupon has expired." };
    if (coupon.maxUses && coupon.usageCount >= coupon.maxUses) return { coupon: null, error: "This coupon has reached its usage limit." };
    if (subtotal < Number(coupon.minOrderAmount || 0)) return { coupon: null, error: "Spend " + formatMoney(coupon.minOrderAmount) + " to use this coupon." };
    return { coupon: coupon, error: "" };
  }

  function getTotals() {
    const items = getCartItems();
    const subtotal = D.roundMoney(items.reduce(function (sum, item) { return sum + item.unitPrice * item.quantity; }, 0));
    const check = validateCoupon(state.cartCoupon, subtotal);
    return D.calculateTotals(items, state.coupons, check.coupon ? check.coupon.code : "", getStoreSettings());
  }

  function toast(message, type) {
    const region = document.getElementById("toast-region");
    const element = document.createElement("div");
    element.className = "toast" + (type === "error" ? " error" : "");
    element.innerHTML = icon(type === "error" ? "info" : "check") + '<span>' + escapeHtml(message) + '</span>';
    region.appendChild(element);
    window.setTimeout(function () { element.remove(); }, 3600);
  }

  function openCart() {
    renderCartDrawer();
    drawer.classList.add("open");
    overlay.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
  }

  function closeCart() {
    drawer.classList.remove("open");
    overlay.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
  }

  function openConfirm(action, id, title, message) {
    pendingConfirmation = { action: action, id: id };
    modalRoot.innerHTML = '<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" data-modal-panel><h2 id="confirm-title">' + escapeHtml(title) + '</h2><p>' + escapeHtml(message) + '</p><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="close-modal">Keep it</button><button class="btn btn-danger" type="button" data-action="confirm-action">' + escapeHtml(title) + '</button></div></div></div>';
    document.body.classList.add("modal-open");
  }

  function closeModal() {
    pendingConfirmation = null;
    modalRoot.innerHTML = "";
    document.body.classList.remove("modal-open");
  }

  function addToCart(productId, variant, quantity) {
    const product = getProduct(productId);
    if (!product || product.stock <= 0) { toast("This product is currently out of stock.", "error"); return false; }
    const selectedVariant = variant || product.variants[0];
    const amount = Math.max(1, Math.min(Number(quantity) || 1, product.stock));
    const existing = state.cart.find(function (line) { return line.productId === productId && line.variant === selectedVariant; });
    if (existing) existing.quantity = Math.min(product.stock, existing.quantity + amount);
    else state.cart.push({ productId: productId, variant: selectedVariant, quantity: amount });
    saveState();
    renderHeader();
    renderCartDrawer();
    toast(product.name + " added to your cart.");
    return true;
  }

  function updateCartQuantity(productId, variant, delta) {
    const line = state.cart.find(function (entry) { return entry.productId === productId && entry.variant === variant; });
    if (!line) return;
    const product = getProduct(productId);
    line.quantity += delta;
    if (line.quantity <= 0) state.cart = state.cart.filter(function (entry) { return entry !== line; });
    else if (product) line.quantity = Math.min(line.quantity, product.stock);
    saveState();
    renderHeader();
    renderCartDrawer();
    renderRoute(true);
  }

  function removeFromCart(productId, variant) {
    state.cart = state.cart.filter(function (line) { return !(line.productId === productId && line.variant === variant); });
    saveState();
    renderHeader();
    renderCartDrawer();
    renderRoute(true);
    toast("Item removed from your cart.");
  }

  function toggleWishlist(productId) {
    const product = getProduct(productId);
    if (!product) return;
    if (state.wishlist.includes(productId)) {
      state.wishlist = state.wishlist.filter(function (id) { return id !== productId; });
      toast("Removed from your wishlist.");
    } else {
      state.wishlist.push(productId);
      toast("Saved to your wishlist.");
    }
    saveState();
    renderRoute(true);
  }

  function productCard(product) {
    const onSale = product.compareAtPrice && product.compareAtPrice > product.price;
    const wished = state.wishlist.includes(product.id);
    const productReviews = reviewsForProduct(product.id);
    const averageRating = calculateAverageRating(productReviews);
    return '<article class="product-card">' +
      '<div class="product-image-wrap">' +
        '<a href="#/product/' + encodeURIComponent(product.slug) + '" aria-label="View ' + escapeHtml(product.name) + '"><img class="product-image" src="' + escapeHtml(product.images[0]) + '" alt="' + escapeHtml(product.name) + '" loading="lazy" /></a>' +
        '<div class="product-badges">' + (onSale ? '<span class="badge badge-sale">Sale</span>' : '') + stockBadge(product) + '</div>' +
        '<button class="wishlist-button' + (wished ? ' active' : '') + '" type="button" data-action="toggle-wishlist" data-id="' + product.id + '" aria-label="' + (wished ? 'Remove from' : 'Add to') + ' wishlist">' + icon('heart') + '</button>' +
        '<button class="quick-add" type="button" data-action="add-to-cart" data-id="' + product.id + '" ' + (product.stock <= 0 ? 'disabled' : '') + '>' + (product.stock <= 0 ? 'Out of stock' : 'Quick add') + '</button>' +
      '</div>' +
      '<div class="product-info">' +
        '<p class="product-category">' + escapeHtml(product.category) + '</p>' +
        '<a class="product-title" href="#/product/' + encodeURIComponent(product.slug) + '">' + escapeHtml(product.name) + '</a>' +
        '<div class="product-meta"><div class="product-price">' + formatMoney(product.price) + (onSale ? '<span class="compare-price">' + formatMoney(product.compareAtPrice) + '</span>' : '') + '</div>' + ratingStars(averageRating, productReviews.length) + '</div>' +
        stockNote(product) +
      '</div>' +
    '</article>';
  }

  function productGrid(products) {
    return products.length ? '<div class="product-grid">' + products.map(productCard).join('') + '</div>' : emptyState("bag", "No products found", "Try changing your search or filters to discover something new.", "Clear filters", "clear-filters");
  }

  function emptyState(iconName, title, text, buttonText, action) {
    return '<div class="empty-state"><div class="empty-icon">' + icon(iconName) + '</div><h3>' + escapeHtml(title) + '</h3><p>' + escapeHtml(text) + '</p>' + (buttonText ? '<button class="btn btn-primary" type="button" data-action="' + action + '">' + escapeHtml(buttonText) + '</button>' : '') + '</div>';
  }

  function renderHeader() {
    const site = content();
    document.getElementById('announcement').innerHTML = escapeHtml(site.announcement || site.tagline) + ' · Free shipping over <strong>' + formatMoney(getStoreSettings().freeShippingThreshold) + '</strong>';
    const route = parseRoute();
    const path = route.path;
    const user = getUser();
    const navItems = [
      { href: "#/", label: "Home", match: "/" },
      { href: "#/store", label: "Store", match: "/store" },
      { href: "#/track-order", label: "Track Order", match: "/track-order" },
      { href: "#/about", label: "About", match: "/about" },
      { href: "#/contact", label: "Contact", match: "/contact" }
    ];
    const searchQuery = route.query.get("q") || "";
    const menu = user
      ? '<div class="user-menu hidden" id="user-menu"><a href="#/account">' + icon('user') + 'My Account</a><a href="#/account?tab=orders">' + icon('package') + 'My Orders</a><a href="#/account?tab=wishlist">' + icon('heart') + 'Wishlist</a>' + (user.role === 'ADMIN' ? '<a href="#/admin">' + icon('dashboard') + 'Admin Panel</a>' : '') + '<div class="menu-divider"></div><button type="button" data-action="logout">' + icon('logout') + 'Logout</button></div>'
      : '<div class="user-menu hidden" id="user-menu"><a href="#/login">' + icon('user') + 'Login</a><a href="#/register">' + icon('plus') + 'Create an account</a></div>';
    header.innerHTML = '<div class="header-inner">' +
      '<button class="icon-btn mobile-menu-button" type="button" data-action="toggle-mobile-menu" aria-label="Open menu">' + icon('menu') + '</button>' +
      logo() +
      '<nav class="main-nav" aria-label="Main navigation">' + navItems.map(function (item) { return '<a class="' + (path === item.match ? 'active' : '') + '" href="' + item.href + '">' + item.label + '</a>'; }).join('') + '</nav>' +
      '<div class="header-actions">' +
        '<div class="header-search">' + icon('search', 'search-icon') + '<input id="global-search" type="search" placeholder="Search products…" aria-label="Search products" value="' + escapeHtml(searchQuery) + '" autocomplete="off" /><div id="search-suggestions"></div></div>' +
        '<select class="currency-select" data-currency-select aria-label="Display currency">' + Object.keys(CONFIG.currencies).map(function (code) { return '<option value="' + code + '" ' + (state.currency === code ? 'selected' : '') + '>' + code + '</option>'; }).join('') + '</select>' +
        '<div class="user-menu-wrap"><button class="icon-btn" type="button" data-action="toggle-user-menu" aria-label="User menu">' + icon('user') + '</button>' + menu + '</div>' +
        '<button class="icon-btn cart-button" type="button" data-action="open-cart" aria-label="Open shopping cart">' + icon('bag') + (cartCount() ? '<span class="cart-count">' + cartCount() + '</span>' : '') + '</button>' +
      '</div>' +
    '</div>' +
    '<nav class="mobile-nav" id="mobile-nav" aria-label="Mobile navigation">' + navItems.map(function (item) { return '<a href="' + item.href + '">' + item.label + '</a>'; }).join('') + (user ? '<a href="#/account">My Account</a>' : '<a href="#/login">Login / Register</a>') + (user && user.role === 'ADMIN' ? '<a href="#/admin">Admin Panel</a>' : '') + '</nav>';
  }

  function renderFooter() {
    const site = content();
    const categories = state.categories || [];
    footer.innerHTML = '<div class="footer-main">' +
      '<div class="footer-about">' + logo() + '<p>' + escapeHtml(site.tagline || '') + '</p><div class="footer-social">' + (site.contactEmail ? '<a href="mailto:' + escapeHtml(site.contactEmail) + '" aria-label="Email">' + icon('mail') + '</a>' : '') + '</div></div>' +
      '<div class="footer-column"><h4>Shop</h4><a href="#/store">All products</a>' + categories.map(function (category) { return '<a href="#/store?category=' + encodeURIComponent(category.name) + '">' + escapeHtml(category.name) + '</a>'; }).join('') + '</div>' +
      '<div class="footer-column"><h4>Company</h4><a href="#/about">Our story</a><a href="#/contact">Contact us</a><a href="#/track-order">Track an order</a></div>' +
      '<div class="footer-column"><h4>Help</h4><a href="#/track-order">Order tracking</a><a href="#/contact">Shipping & returns</a><a href="#/contact">Contact</a><a href="#/account">My account</a></div>' +
    '</div><div class="footer-bottom"><span>© ' + new Date().getFullYear() + ' ' + escapeHtml(site.brandName || 'Ranisaiba') + '. Made for thoughtful living.</span><span>' + (site.contactAddress ? escapeHtml(site.contactAddress) + ' · ' : '') + escapeHtml(state.currency) + ' pricing</span></div>';
  }

  function parseRoute() {
    const raw = window.location.hash.replace(/^#/, '') || '/';
    const parts = raw.split('?');
    return { path: parts[0] || '/', query: new URLSearchParams(parts[1] || '') };
  }

  function navigate(path) {
    const next = '#' + path;
    if (window.location.hash === next) renderRoute();
    else window.location.hash = path;
  }

  function renderRoute(preserveScroll) {
    const route = parseRoute();
    const path = route.path;
    let html = '';
    let title = 'Ranisaiba — considered clothing for everyday living';
    if (path === '/') { html = renderHome(); }
    else if (path === '/store') { html = renderStore(route.query); title = 'Shop the collection — Ranisaiba'; }
    else if (path.indexOf('/product/') === 0) {
      const slug = decodeURIComponent(path.slice('/product/'.length));
      if (currentProductSlug !== slug) {
        currentProductSlug = slug;
        selectedGallery = 0;
        productQuantity = 1;
      }
      const product = getProductBySlug(slug);
      html = product ? renderProduct(product) : renderNotFound();
      if (product) title = product.name + ' — Ranisaiba';
    }
    else if (path === '/cart') { html = renderCartPage(); title = 'Your cart — Ranisaiba'; }
    else if (path === '/checkout') { html = renderCheckout(); title = 'Checkout — Ranisaiba'; }
    else if (path.indexOf('/order-confirmation/') === 0) { html = renderOrderConfirmation(decodeURIComponent(path.slice('/order-confirmation/'.length))); title = 'Order confirmed — Ranisaiba'; }
    else if (path === '/login') { html = renderLogin(); title = 'Login — Ranisaiba'; }
    else if (path === '/admin-setup') { html = renderAdminSetup(); title = 'Admin setup — Ranisaiba'; }
    else if (path === '/register') { html = renderRegister(); title = 'Create a customer account — Ranisaiba'; }
    else if (path === '/account') { html = renderAccount(route.query); title = 'My account — Ranisaiba'; }
    else if (path === '/track-order') { html = renderTrackOrder(route.query); title = 'Track your order — Ranisaiba'; }
    else if (path === '/about') { html = renderAbout(); title = 'Our story — Ranisaiba'; }
    else if (path === '/contact') { html = renderContact(); title = 'Contact us — Ranisaiba'; }
    else if (path === '/admin' || path.indexOf('/admin/') === 0) { html = renderAdmin(path, route.query); title = 'Admin — Ranisaiba'; }
    else { html = renderNotFound(); title = 'Page not found — Ranisaiba'; }
    app.innerHTML = html;
    document.title = title;
    renderHeader();
    renderFooter();
    renderCartDrawer();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderNotFound() {
    return '<div class="container section">' + emptyState('search', 'This page wandered off', 'The link may be old, or the page may have moved. Let’s get you back to the good things.', 'Back to home', 'go-home') + '</div>';
  }

  function renderHome() {
    const site = content();
    const allProducts = getProducts().filter(function (product) { return product.isActive !== false; });
    const featuredProducts = allProducts.filter(function (product) { return product.isFeatured; });
    const featured = (featuredProducts.length ? featuredProducts : allProducts).slice(0, 4);
    const categories = state.categories || [];
    const admin = getUser()?.role === 'ADMIN';
    const catalogEmpty = emptyState('box', allProducts.length ? 'No featured products' : 'Your collection is ready to be added', allProducts.length ? 'Choose a product to feature from the admin panel.' : (admin ? 'Add your first product, then it will appear here.' : 'New products are coming soon. Please check back shortly.'), admin && !allProducts.length ? 'Add your first product' : '', admin && !allProducts.length ? 'new-product' : '');
    return '<section class="hero container">' +
      '<div class="hero-copy"><span class="eyebrow">' + escapeHtml(site.heroEyebrow) + '</span><h1>' + escapeHtml(site.heroTitle) + '</h1><p>' + escapeHtml(site.heroText) + '</p><div class="hero-actions"><a class="btn btn-primary" href="#/store">Shop the collection ' + icon('arrowRight') + '</a><a class="btn btn-secondary" href="#/track-order">Track your order</a></div><div class="hero-footnote">' + icon('leaf') + escapeHtml(site.tagline) + '</div></div>' +
      '<div class="hero-visual"><img src="' + escapeHtml(site.heroImage || 'assets/placeholder.svg') + '" alt="' + escapeHtml(site.heroTitle) + '" /><div class="hero-float-card"><span class="float-icon">' + icon('package') + '</span><strong>' + escapeHtml(site.brandName) + '</strong><small>' + escapeHtml(site.tagline) + '</small></div></div>' +
    '</section>' +
    '<div class="trust-strip container">' +
      '<div class="trust-item">' + icon('truck') + '<div><strong>Careful shipping</strong><small>From our door to yours</small></div></div>' +
      '<div class="trust-item">' + icon('shield') + '<div><strong>Secure checkout</strong><small>Shop with confidence</small></div></div>' +
      '<div class="trust-item">' + icon('headphones') + '<div><strong>Here to help</strong><small>Friendly support</small></div></div>' +
      '<div class="trust-item">' + icon('refresh') + '<div><strong>Easy returns</strong><small>Simple, stress-free returns</small></div></div>' +
    '</div>' +
    '<section class="section container"><div class="section-heading"><div><span class="eyebrow">Selected for you</span><h2>Featured products</h2><p>Your latest collection, all in one place.</p></div><a class="text-link" href="#/store">Shop all products ' + icon('arrowRight') + '</a></div>' + (featured.length ? '<div class="product-grid">' + featured.map(productCard).join('') + '</div>' : catalogEmpty) + '</section>' +
    '<section class="section-sm container"><div class="section-heading"><div><span class="eyebrow">Browse</span><h2>Shop by category</h2></div></div>' + (categories.length ? '<div class="category-grid">' + categories.map(function (category) {
      return '<a class="category-card" href="#/store?category=' + encodeURIComponent(category.name) + '"><img src="' + escapeHtml(category.image || 'assets/placeholder.svg') + '" alt="' + escapeHtml(category.name) + '" loading="lazy" /><div class="category-card-content"><h3>' + escapeHtml(category.name) + '</h3><span>' + getCategoryCount(category.name) + ' pieces · ' + escapeHtml(category.description) + '</span>' + icon('arrowRight') + '</div></a>';
    }).join('') + '</div>' : emptyState('box', 'No categories yet', admin ? 'Add a category while creating your first product.' : 'Categories will appear here once they are added.', '', '')) + '</section>' +
    '<section class="section container"><div class="story-banner"><div class="story-image"><img src="' + escapeHtml(site.aboutImage || 'assets/placeholder.svg') + '" alt="' + escapeHtml(site.aboutTitle) + '" loading="lazy" /></div><div class="story-copy"><span class="eyebrow">Our philosophy</span><h2>' + escapeHtml(site.aboutTitle) + '</h2><p>' + escapeHtml(site.aboutText) + '</p><a class="btn btn-light" href="#/about">Read our story ' + icon('arrowRight') + '</a></div></div></section>' +
    '<section class="section-sm container"><div class="newsletter"><div><span class="eyebrow">Stay connected</span><h2>' + escapeHtml(site.newsletterTitle) + '</h2><p>' + escapeHtml(site.newsletterText) + '</p></div><form class="newsletter-form" data-form="newsletter"><input class="input" type="email" name="email" placeholder="Your email address" aria-label="Email address" required /><button class="btn btn-primary" type="submit">Join us ' + icon('arrowRight') + '</button></form></div></section>';
  }

  function storeFiltersFromQuery(query) {
    const defaults = { category: '', min: '', max: '', inStock: false, rating: 0, sort: 'featured', q: '' };
    const filters = { ...defaults, ...(state.storeFilters || {}) };
    ['category', 'q', 'min', 'max', 'inStock', 'rating', 'sort'].forEach(function (key) {
      if (query.has(key)) filters[key] = query.get(key);
    });
    filters.inStock = filters.inStock === true || filters.inStock === 'true' || filters.inStock === 'on';
    filters.rating = Number(filters.rating) || 0;
    filters.sort = filters.sort || 'featured';
    state.storeFilters = filters;
    return filters;
  }

  function filteredStoreProducts(filters) {
    const query = String(filters.q || '').trim().toLowerCase();
    let products = getProducts().filter(function (product) {
      if (product.isActive === false) return false;
      if (filters.category && product.category !== filters.category) return false;
      if (query && !(product.name + ' ' + product.category + ' ' + product.description + ' ' + product.sku).toLowerCase().includes(query)) return false;
      const price = displayAmount(product.price);
      if (filters.min !== '' && price < Number(filters.min)) return false;
      if (filters.max !== '' && price > Number(filters.max)) return false;
      if (filters.inStock && product.stock <= 0) return false;
      if (filters.rating && calculateAverageRating(reviewsForProduct(product.id)) < Number(filters.rating)) return false;
      return true;
    });
    switch (filters.sort) {
      case 'newest': products.sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }); break;
      case 'price-asc': products.sort(function (a, b) { return a.price - b.price; }); break;
      case 'price-desc': products.sort(function (a, b) { return b.price - a.price; }); break;
      case 'rating': products.sort(function (a, b) { return b.rating - a.rating; }); break;
      default: products.sort(function (a, b) { return Number(b.isFeatured) - Number(a.isFeatured); });
    }
    return products;
  }

  function renderStore(query) {
    const filters = storeFiltersFromQuery(query);
    const products = filteredStoreProducts(filters);
    const visible = products.slice(0, state.storeLimit || 8);
    const categories = state.categories || [];
    const chips = [];
    if (filters.q) chips.push({ key: 'q', label: 'Search: ' + filters.q });
    if (filters.category) chips.push({ key: 'category', label: filters.category });
    if (filters.min !== '') chips.push({ key: 'min', label: 'Min ' + formatMoney(baseAmount(filters.min)) });
    if (filters.max !== '') chips.push({ key: 'max', label: 'Max ' + formatMoney(baseAmount(filters.max)) });
    if (filters.inStock) chips.push({ key: 'inStock', label: 'In stock only' });
    if (filters.rating) chips.push({ key: 'rating', label: filters.rating + '+ stars' });
    return '<section class="page-hero container"><div class="breadcrumbs"><a href="#/">Home</a>' + icon('chevronRight') + '<span>Store</span></div><span class="eyebrow">The collection</span><h1>Find your everyday favorite.</h1><p>Useful, beautiful and made to be lived with. Explore our considered collection of clothing for everyday and festive wear.</p></section>' +
    '<div class="store-layout container"><aside class="filters" id="store-filters"><div class="filter-header"><h3>Filters</h3><button class="text-link" type="button" data-action="clear-filters">Clear all</button></div>' +
      '<div class="filter-group"><h4>Category</h4><button class="filter-option ' + (!filters.category ? 'active' : '') + '" type="button" data-action="set-category" data-category=""><span>All categories</span><span class="count">' + getProducts().filter(function (p) { return p.isActive !== false; }).length + '</span></button>' + categories.map(function (category) {
        return '<button class="filter-option ' + (filters.category === category.name ? 'active' : '') + '" type="button" data-action="set-category" data-category="' + escapeHtml(category.name) + '"><span>' + escapeHtml(category.name) + '</span><span class="count">' + getCategoryCount(category.name) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="filter-group"><h4>Price (' + escapeHtml(state.currency) + ')</h4><form data-form="price-filter"><div class="price-inputs"><input type="number" min="0" step="any" name="min" placeholder="Min" aria-label="Minimum price" value="' + escapeHtml(filters.min) + '" /><input type="number" min="0" step="any" name="max" placeholder="Max" aria-label="Maximum price" value="' + escapeHtml(filters.max) + '" /></div><button class="btn btn-secondary btn-sm btn-full" type="submit">Apply price</button></form></div>' +
      '<div class="filter-group"><h4>Availability</h4><label class="filter-option"><span>In stock only</span><input type="checkbox" data-filter="inStock" ' + (filters.inStock ? 'checked' : '') + ' /></label></div>' +
      '<div class="filter-group"><h4>Minimum rating</h4><select class="select" data-filter="rating" aria-label="Minimum rating"><option value="0">Any rating</option><option value="4" ' + (filters.rating === 4 ? 'selected' : '') + '>4 stars & up</option><option value="4.5" ' + (filters.rating === 4.5 ? 'selected' : '') + '>4.5 stars & up</option><option value="4.8" ' + (filters.rating === 4.8 ? 'selected' : '') + '>4.8 stars & up</option></select></div>' +
    '</aside><div class="store-content"><div class="store-toolbar"><button class="btn btn-secondary btn-sm mobile-filter-button" type="button" data-action="toggle-filters">' + icon('filter') + 'Filters</button><h2>' + products.length + ' thoughtful ' + (products.length === 1 ? 'find' : 'finds') + '</h2><div class="toolbar-controls"><select class="select" data-store-sort aria-label="Sort products"><option value="featured" ' + (filters.sort === 'featured' ? 'selected' : '') + '>Featured</option><option value="newest" ' + (filters.sort === 'newest' ? 'selected' : '') + '>Newest</option><option value="price-asc" ' + (filters.sort === 'price-asc' ? 'selected' : '') + '>Price: low to high</option><option value="price-desc" ' + (filters.sort === 'price-desc' ? 'selected' : '') + '>Price: high to low</option><option value="rating" ' + (filters.sort === 'rating' ? 'selected' : '') + '>Top rated</option></select></div></div>' +
      (chips.length ? '<div class="active-filters">' + chips.map(function (chip) { return '<span class="filter-chip">' + escapeHtml(chip.label) + '<button type="button" data-action="remove-filter" data-filter="' + chip.key + '" aria-label="Remove filter">' + icon('x') + '</button></span>'; }).join('') + '</div>' : '') +
      (visible.length ? '<div class="product-grid store-grid">' + visible.map(productCard).join('') + '</div>' : emptyState('search', 'Nothing matches just yet', 'Try a different search or clear your filters to see the full collection.', 'Clear filters', 'clear-filters')) +
      (products.length > visible.length ? '<div class="load-more-wrap"><button class="btn btn-secondary" type="button" data-action="load-more">Load more products ' + icon('chevronDown') + '</button></div>' : '') +
    '</div></div>';
  }

  function renderProduct(product) {
    if (selectedGallery >= product.images.length) selectedGallery = 0;
    const selectedImage = product.images[selectedGallery] || product.images[0];
    const variant = product.variants[0];
    const reviews = reviewsForProduct(product.id);
    const average = calculateAverageRating(reviews);
    const totalReviews = reviews.length;
    const related = getProducts().filter(function (item) { return item.category === product.category && item.id !== product.id && item.isActive !== false; }).slice(0, 3);
    const existingReview = getUser() && reviews.find(function (review) { return review.userId === getUser().id; });
    const counts = [5, 4, 3, 2, 1].map(function (star) { return reviews.filter(function (review) { return Number(review.rating) === star; }).length; });
    const bars = [5, 4, 3, 2, 1].map(function (star, index) {
      const count = counts[index];
      const percent = totalReviews ? Math.round(count / totalReviews * 100) : 0;
      return '<div class="rating-bar"><span>' + star + ' ★</span><div class="bar-track"><div class="bar-fill" style="width:' + percent + '%"></div></div><span>' + count + '</span></div>';
    }).join('');
    return '<div class="container"><div class="breadcrumbs" style="padding-top:25px"><a href="#/">Home</a>' + icon('chevronRight') + '<a href="#/store">Store</a>' + icon('chevronRight') + '<span>' + escapeHtml(product.name) + '</span></div></div>' +
    '<section class="product-detail container"><div class="gallery"><div class="gallery-main"><img id="gallery-main-image" src="' + escapeHtml(selectedImage) + '" alt="' + escapeHtml(product.name) + '" /></div><div class="gallery-thumbs">' + product.images.map(function (image, index) { return '<button class="gallery-thumb ' + (index === selectedGallery ? 'active' : '') + '" type="button" data-action="gallery-thumb" data-index="' + index + '" data-image="' + escapeHtml(image) + '" aria-label="View image ' + (index + 1) + '"><img src="' + escapeHtml(image) + '" alt="" /></button>'; }).join('') + '</div></div>' +
      '<div class="product-detail-info"><span class="eyebrow">' + escapeHtml(product.category) + '</span><h1>' + escapeHtml(product.name) + '</h1><div class="detail-rating">' + ratingStars(average, totalReviews) + '<a href="#reviews">Read reviews</a></div><div class="detail-price" id="detail-price">' + formatMoney(productPrice(product, variant)) + (product.compareAtPrice ? '<span class="compare-price">' + formatMoney(product.compareAtPrice) + '</span>' : '') + '</div><p class="detail-description">' + escapeHtml(product.shortDescription) + '</p><div class="detail-meta"><span>' + icon('package') + 'SKU: ' + escapeHtml(product.sku) + '</span><span>' + (product.stock > 0 ? icon('check') + 'In stock' : icon('x') + 'Out of stock') + '</span></div>' +
        '<label class="variant-label" for="product-variant">Choose an option</label><select class="select variant-select" id="product-variant" data-product-variant data-product-id="' + product.id + '">' + product.variants.map(function (option) { return '<option value="' + escapeHtml(option) + '">' + escapeHtml(option) + '</option>'; }).join('') + '</select>' +
        '<div class="quantity-row"><span class="field-label">Quantity</span><div class="quantity-stepper"><button type="button" data-action="product-qty" data-delta="-1" aria-label="Decrease quantity">' + icon('minus') + '</button><span id="product-quantity">1</span><button type="button" data-action="product-qty" data-delta="1" aria-label="Increase quantity">' + icon('plus') + '</button></div><span class="small muted">Max ' + product.stock + '</span></div>' +
        '<div class="detail-actions"><button class="btn btn-primary" type="button" data-action="add-to-cart" data-id="' + product.id + '" ' + (product.stock <= 0 ? 'disabled' : '') + '>' + icon('bag') + (product.stock <= 0 ? 'Out of stock' : 'Add to cart') + '</button><button class="btn btn-secondary" type="button" data-action="buy-now" data-id="' + product.id + '" ' + (product.stock <= 0 ? 'disabled' : '') + '>Buy now</button><button class="icon-btn wishlist-button' + (state.wishlist.includes(product.id) ? ' active' : '') + '" style="position:static;flex-shrink:0;border:1px solid var(--line)" type="button" data-action="toggle-wishlist" data-id="' + product.id + '" aria-label="Toggle wishlist">' + icon('heart') + '</button></div>' +
        '<div class="detail-assurance"><span>' + icon('truck') + 'Free shipping over ' + formatMoney(getStoreSettings().freeShippingThreshold) + '</span><span>' + icon('refresh') + 'Easy returns</span><span>' + icon('shield') + 'Secure checkout</span></div>' +
        '<div class="specifications"><h3>The details</h3><table class="spec-table"><tbody>' + Object.keys(product.specifications || {}).map(function (key) { return '<tr><td>' + escapeHtml(key) + '</td><td>' + escapeHtml(product.specifications[key]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '</div></section>' +
    '<section class="reviews-section container" id="reviews"><div class="section-heading"><div><span class="eyebrow">Community notes</span><h2>Reviews & ratings</h2></div></div><div class="review-summary"><div class="average-rating"><strong>' + Number(average).toFixed(1) + '</strong>' + ratingStars(average) + '<small>' + totalReviews + ' customer reviews</small></div><div class="rating-bars">' + bars + '</div></div>' +
      '<div class="review-list">' + (reviews.length ? reviews.map(function (review) { return '<article class="review-card"><div class="review-card-head"><div>' + ratingStars(review.rating) + '<strong style="margin-left:8px">' + escapeHtml(review.username) + '</strong></div><small>' + formatDate(review.createdAt) + '</small></div><p>' + escapeHtml(review.comment) + '</p></article>'; }).join('') : '<p class="muted">No written reviews yet. Be the first to share your experience.</p>') + '</div>' +
      (getUser() ? (existingReview ? '<div class="form-success">You have already reviewed this product. Thank you for sharing your experience.</div>' : '<form class="review-form" data-form="review" data-product-id="' + product.id + '"><h3>Share your experience</h3><div class="form-row"><div class="field"><label for="review-rating">Rating</label><select class="select" id="review-rating" name="rating"><option value="5">5 — Loved it</option><option value="4">4 — Really good</option><option value="3">3 — It was okay</option><option value="2">2 — Could be better</option><option value="1">1 — Not for me</option></select></div></div><div class="field"><label for="review-comment">Your review</label><textarea id="review-comment" name="comment" placeholder="What did you think?" required></textarea></div><button class="btn btn-primary" type="submit">Post review</button></form>') : '<div class="review-form"><h3>Have you tried this piece?</h3><p>Log in to leave a review and help other shoppers.</p><a class="btn btn-primary" href="#/login">Log in to review</a></div>') +
    '</section>' +
    (related.length ? '<section class="related-section container"><div class="section-heading"><div><span class="eyebrow">Keep looking</span><h2>You may also like</h2></div><a class="text-link" href="#/store?category=' + encodeURIComponent(product.category) + '">More ' + escapeHtml(product.category) + ' ' + icon('arrowRight') + '</a></div><div class="product-grid">' + related.map(productCard).join('') + '</div></section>' : '');
  }

  function renderCartDrawer() {
    const items = getCartItems();
    const totals = getTotals();
    drawer.innerHTML = '<div class="drawer-header"><h2>Your cart <span class="muted small">(' + cartCount() + ')</span></h2><button class="icon-btn" type="button" data-action="close-cart" aria-label="Close cart">' + icon('x') + '</button></div>' +
      (items.length ? '<div class="drawer-body">' + items.map(function (item) {
        return '<div class="drawer-line"><a href="#/product/' + encodeURIComponent(item.slug) + '" data-action="close-cart"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.productName) + '" /></a><div><h3>' + escapeHtml(item.productName) + '</h3><p>' + escapeHtml(item.variant) + '</p><div class="quantity-stepper"><button type="button" data-action="cart-qty" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variant) + '" data-delta="-1" aria-label="Decrease quantity">' + icon('minus') + '</button><span>' + item.quantity + '</span><button type="button" data-action="cart-qty" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variant) + '" data-delta="1" aria-label="Increase quantity">' + icon('plus') + '</button></div></div><div><div class="drawer-line-price">' + formatMoney(item.unitPrice * item.quantity) + '</div><button class="remove-button" type="button" data-action="remove-cart" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variant) + '">' + icon('trash') + '</button></div></div>';
      }).join('') + '</div><div class="drawer-footer"><div class="drawer-subtotal"><span>Subtotal</span><span>' + formatMoney(totals.subtotal) + '</span></div><p class="small muted">Shipping and taxes calculated at checkout.</p><a class="btn btn-primary btn-full" href="#/checkout" data-action="close-cart">Checkout ' + icon('arrowRight') + '</a><a class="btn btn-ghost btn-full" href="#/cart" data-action="close-cart" style="margin-top:6px">View full cart</a></div>' : '<div class="drawer-body"><div class="drawer-empty"><div><div class="empty-icon">' + icon('bag') + '</div><h3>Your cart is empty</h3><p>Find something thoughtful for your everyday.</p><a class="btn btn-primary" href="#/store" data-action="close-cart">Browse the store</a></div></div></div>');
  }

  function summaryRows(totals) {
    return '<div class="summary-row"><span>Subtotal</span><strong>' + formatMoney(totals.subtotal) + '</strong></div>' +
      (totals.discount > 0 ? '<div class="summary-row discount"><span>Discount</span><strong>− ' + formatMoney(totals.discount) + '</strong></div>' : '') +
      '<div class="summary-row"><span>Shipping</span><strong>' + (totals.shippingFee === 0 ? 'Free' : formatMoney(totals.shippingFee)) + '</strong></div>' +
      '<div class="summary-row"><span>Tax' + (totals.taxRate == null ? '' : ' (' + Math.round(Number(totals.taxRate) * 100) + '%)') + '</span><strong>' + formatMoney(totals.tax) + '</strong></div>' +
      '<div class="summary-row total"><span>Grand total</span><strong>' + formatMoney(totals.total) + '</strong></div>';
  }

  function shippingProgress(totals) {
    if (!totals.subtotal) return '';
    const remaining = getStoreSettings().freeShippingThreshold - (totals.subtotal - totals.discount);
    return remaining > 0
      ? '<div class="shipping-progress">Add <strong>' + formatMoney(remaining) + '</strong> more for free shipping.</div>'
      : '<div class="shipping-progress">' + icon('check') + ' You’ve unlocked <strong>free shipping</strong>.</div>';
  }

  function renderCartPage() {
    const items = getCartItems();
    const totals = getTotals();
    if (!items.length) return '<div class="container section">' + emptyState('bag', 'Your cart is empty', 'Your next favorite thing is waiting in the store.', 'Browse the store', 'go-store') + '</div>';
    return '<section class="cart-page container"><div class="breadcrumbs"><a href="#/">Home</a>' + icon('chevronRight') + '<span>Cart</span></div><h1>Your cart</h1><div class="cart-layout"><div class="cart-items">' + items.map(function (item) {
      return '<div class="cart-line"><a href="#/product/' + encodeURIComponent(item.slug) + '"><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.productName) + '" /></a><div class="cart-line-info"><h3><a href="#/product/' + encodeURIComponent(item.slug) + '">' + escapeHtml(item.productName) + '</a></h3><p>' + escapeHtml(item.variant) + ' · ' + formatMoney(item.unitPrice) + ' each</p><div class="cart-line-actions"><div class="quantity-stepper"><button type="button" data-action="cart-qty" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variant) + '" data-delta="-1" aria-label="Decrease quantity">' + icon('minus') + '</button><span>' + item.quantity + '</span><button type="button" data-action="cart-qty" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variant) + '" data-delta="1" aria-label="Increase quantity">' + icon('plus') + '</button></div><button class="remove-button" type="button" data-action="remove-cart" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variant) + '">' + icon('trash') + 'Remove</button></div></div><div class="cart-line-price">' + formatMoney(item.unitPrice * item.quantity) + '</div></div>';
    }).join('') + '<a class="text-link" href="#/store" style="margin-top:22px">' + icon('arrowRight') + 'Continue shopping</a></div>' +
      '<aside class="order-summary"><h2>Order summary</h2>' + shippingProgress(totals) + '<form class="coupon-form" data-form="coupon"><input class="input" name="coupon" placeholder="Coupon code" aria-label="Coupon code" value="' + escapeHtml(state.cartCoupon) + '" /><button class="btn btn-secondary btn-sm" type="submit">Apply</button></form>' + (state.cartCoupon ? '<p class="coupon-message">Code ' + escapeHtml(state.cartCoupon) + ' applied. <button class="text-link" type="button" data-action="remove-coupon" style="border:0;background:none;padding:0">Remove</button></p>' : '<p class="field-hint">Enter a code if you have one.</p>') + summaryRows(totals) + '<a class="btn btn-primary btn-full" href="#/checkout" style="margin-top:20px">Proceed to checkout ' + icon('arrowRight') + '</a></aside></div></section>';
  }

  function renderCheckout() {
    const items = getCartItems();
    const totals = getTotals();
    if (!items.length) return '<div class="container section">' + emptyState('bag', 'There’s nothing to check out yet', 'Add a few favorites to your cart first.', 'Browse the store', 'go-store') + '</div>';
    const user = getUser();
    const address = user && user.address ? user.address : {};
    const value = function (key, fallback) { return escapeHtml(address[key] || (key === 'fullName' ? user?.fullName : key === 'email' ? user?.email : key === 'phone' ? user?.phone : '') || fallback || ''); };
    return '<section class="checkout-page container"><div class="breadcrumbs"><a href="#/cart">Cart</a>' + icon('chevronRight') + '<span>Checkout</span></div><h1>Checkout</h1><div class="checkout-layout"><form class="checkout-form" data-form="checkout"><h2>Shipping details</h2><div class="form-row"><div class="field"><label for="checkout-name">Full name</label><input id="checkout-name" name="fullName" value="' + value('fullName') + '" required /></div><div class="field"><label for="checkout-email">Email</label><input id="checkout-email" name="email" type="email" value="' + value('email') + '" required /></div></div><div class="form-row"><div class="field"><label for="checkout-phone">Phone</label><input id="checkout-phone" name="phone" type="tel" value="' + value('phone') + '" /></div><div class="field"><label for="checkout-country">Country</label><input id="checkout-country" name="country" value="' + value('country', 'Nepal') + '" required /></div></div><div class="field"><label for="checkout-street">Street address</label><input id="checkout-street" name="street" value="' + value('street') + '" placeholder="House number and street" required /></div><div class="form-row"><div class="field"><label for="checkout-city">City</label><input id="checkout-city" name="city" value="' + value('city') + '" required /></div><div class="field"><label for="checkout-state">State / Province</label><input id="checkout-state" name="state" value="' + value('state') + '" required /></div></div><div class="field"><label for="checkout-postal">Postal code</label><input id="checkout-postal" name="postalCode" value="' + value('postalCode') + '" required /></div><h3>Payment method</h3><div class="payment-methods"><label class="payment-option"><input type="radio" name="paymentMethod" value="COD" checked /><span>' + icon('banknote') + '</span><span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span></label><label class="payment-option"><input type="radio" name="paymentMethod" value="CARD" /><span>' + icon('creditCard') + '</span><span><strong>Card payment</strong><small>Card details are not collected by this static site</small></span></label><label class="payment-option"><input type="radio" name="paymentMethod" value="WALLET" /><span>' + icon('wallet') + '</span><span><strong>Digital wallet</strong><small>Wallet confirmation is not processed by this static site</small></span></label></div><button class="btn btn-primary btn-full" type="submit">Place order · ' + formatMoney(totals.total) + ' ' + icon('arrowRight') + '</button><p class="field-hint text-center" style="margin:12px 0 0">This static site does not process real payments.</p></form>' +
      '<aside class="order-summary checkout-summary"><h2>Your order</h2><div class="cart-mini-list">' + items.map(function (item) { return '<div class="cart-mini-item"><img src="' + escapeHtml(item.image) + '" alt="" /><div><strong>' + escapeHtml(item.productName) + '</strong><small>' + escapeHtml(item.variant) + ' · Qty ' + item.quantity + '</small></div><span>' + formatMoney(item.unitPrice * item.quantity) + '</span></div>'; }).join('') + '</div>' + summaryRows(totals) + '<a class="text-link" href="#/cart" style="margin-top:18px">Edit cart</a></aside></div></section>';
  }

  function renderOrderConfirmation(trackingId) {
    const order = state.orders.find(function (entry) { return entry.trackingId.toLowerCase() === String(trackingId).toLowerCase(); });
    if (!order) return '<div class="container section">' + emptyState('package', 'Order not found', 'We could not find that tracking ID. Check the link or try tracking your order.', 'Track an order', 'go-track') + '</div>';
    return '<section class="container section"><div class="empty-state" style="background:var(--cream-soft);border-style:solid"><div class="empty-icon">' + icon('check') + '</div><span class="eyebrow">Order confirmed</span><h1 style="font-size:3rem;margin:12px 0">Thank you, ' + escapeHtml((order.shippingAddress && order.shippingAddress.fullName || getUser()?.fullName || 'friend').split(' ')[0]) + '.</h1><p>Your order is in good hands. We’ll send updates as it makes its way to you.</p><div style="display:inline-flex;gap:10px;align-items:center;padding:12px 18px;background:var(--white);border-radius:9px"><strong>Tracking ID:</strong><span>' + escapeHtml(order.trackingId) + '</span></div><div style="display:flex;justify-content:center;gap:10px;margin-top:25px;flex-wrap:wrap"><a class="btn btn-primary" href="#/track-order?id=' + encodeURIComponent(order.trackingId) + '">Track my order ' + icon('arrowRight') + '</a><a class="btn btn-secondary" href="#/store">Continue shopping</a></div></div><div class="track-result" style="margin-top:25px"><div class="track-result-header"><div><h2>Order summary</h2><p>Placed ' + formatDate(order.createdAt) + '</p></div>' + statusBadge(order.status) + '</div><div class="track-details" style="margin-top:22px"><div><h3>Items</h3>' + order.items.map(function (item) { return '<div class="tracked-item"><img src="' + escapeHtml(item.image || 'assets/placeholder.svg') + '" alt="" /><div><strong>' + escapeHtml(item.productName) + '</strong><small>' + escapeHtml(item.variant) + ' · Qty ' + item.quantity + '</small></div><strong>' + formatMoney(item.unitPrice * item.quantity) + '</strong></div>'; }).join('') + '</div><div><h3>Shipping to</h3><p>' + escapeHtml(order.shippingAddress.fullName) + '<br>' + escapeHtml(order.shippingAddress.street) + '<br>' + escapeHtml(order.shippingAddress.city) + ', ' + escapeHtml(order.shippingAddress.state) + '<br>' + escapeHtml(order.shippingAddress.country) + '</p><h3 style="margin-top:20px">Total</h3><p><strong>' + formatMoney(order.total) + '</strong></p></div></div></div></section>';
  }

  function renderAdminSetup() {
    const hasAdmin = state.users.some(function (entry) { return entry.role === 'ADMIN'; });
    if (hasAdmin) {
      return '<div class="auth-page"><div class="auth-card">' + logo() + '<h1>Admin setup is complete</h1><p>An administrator account already exists. Please sign in to manage the store.</p><a class="btn btn-primary btn-full" href="#/login">Go to login ' + icon('arrowRight') + '</a></div></div>';
    }
    return '<div class="auth-page"><div class="auth-card">' + logo() + '<h1>Set up an admin account</h1><p>Create the first administrator account and choose your own password to manage the store.</p><form data-form="admin-setup"><div class="field"><label for="setup-name">Full name</label><input id="setup-name" name="fullName" autocomplete="name" required /></div><div class="form-row"><div class="field"><label for="setup-username">Username</label><input id="setup-username" name="username" autocomplete="username" required /></div><div class="field"><label for="setup-email">Email</label><input id="setup-email" name="email" type="email" autocomplete="email" required /></div></div><div class="field"><label for="setup-password">Password</label><div class="password-wrap"><input id="setup-password" name="password" type="password" autocomplete="new-password" minlength="8" required data-password-input /><button class="icon-btn password-toggle" type="button" data-action="toggle-password" data-target="setup-password" aria-label="Show password">' + icon('eye') + '</button></div><div class="password-strength" data-password-strength><span></span><span></span><span></span><span></span></div><span class="field-hint">Use 8+ characters with a number and a symbol.</span></div><button class="btn btn-primary btn-full" type="submit">Create admin account ' + icon('arrowRight') + '</button></form><div class="form-note">First-admin setup: this account is saved in this browser. Use a strong, unique password.</div></div></div>';
  }

  function renderLogin() {
    const user = getUser();
    if (user) return '<div class="auth-page"><div class="auth-card"><div class="text-center">' + logo() + '<h1>You’re already signed in</h1><p>Welcome back, ' + escapeHtml(user.fullName || user.username) + '.</p><a class="btn btn-primary btn-full" href="#/account">Go to my account ' + icon('arrowRight') + '</a></div></div></div>';
    const hasAdmin = state.users.some(function (entry) { return entry.role === 'ADMIN'; });
    if (!hasAdmin) return renderAdminSetup();
    return '<div class="auth-page"><div class="auth-card">' + logo() + '<h1>Welcome back</h1><p>Sign in to your customer or administrator account.</p><form data-form="login"><div class="field"><label for="login-username">Username</label><input id="login-username" name="username" autocomplete="username" placeholder="Your username" required /></div><div class="field"><label for="login-password">Password</label><div class="password-wrap"><input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="Your password" required /><button class="icon-btn password-toggle" type="button" data-action="toggle-password" data-target="login-password" aria-label="Show password">' + icon('eye') + '</button></div></div><button class="btn btn-primary btn-full" type="submit">Sign in ' + icon('arrowRight') + '</button></form><p class="auth-switch">New to ' + escapeHtml(content().brandName) + '? <a href="#/register">Create a customer account</a></p><div class="form-note">Public sign-up creates customer accounts only. Administrator access is managed separately.</div></div></div>';
  }

  function renderRegister() {
    return '<div class="auth-page"><div class="auth-card">' + logo() + '<h1>Create your customer account</h1><p>Create a customer account for shopping and order tracking.</p><form data-form="register"><div class="field"><label for="register-name">Full name</label><input id="register-name" name="fullName" autocomplete="name" placeholder="Your full name" required /></div><div class="form-row"><div class="field"><label for="register-username">Username</label><input id="register-username" name="username" autocomplete="username" placeholder="Choose a username" required /></div><div class="field"><label for="register-email">Email</label><input id="register-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required /></div></div><div class="field"><label for="register-password">Password</label><div class="password-wrap"><input id="register-password" name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters" minlength="8" required data-password-input /><button class="icon-btn password-toggle" type="button" data-action="toggle-password" data-target="register-password" aria-label="Show password">' + icon('eye') + '</button></div><div class="password-strength" data-password-strength><span></span><span></span><span></span><span></span></div><span class="field-hint">Use 8+ characters with a number and a symbol.</span></div><button class="btn btn-primary btn-full" type="submit">Create customer account ' + icon('arrowRight') + '</button></form><p class="auth-switch">Already have an account? <a href="#/login">Sign in</a></p><div class="form-note">Public sign-up always creates a CUSTOMER account. Accounts are stored locally in this browser.</div></div></div>';
  }

  function renderAccount(query) {
    const user = getUser();
    if (!user) return '<div class="auth-page"><div class="auth-card"><div class="text-center">' + logo() + '<h1>Your account awaits</h1><p>Sign in to view your orders, wishlist and saved details.</p><a class="btn btn-primary btn-full" href="#/login">Sign in ' + icon('arrowRight') + '</a><p class="auth-switch">New here? <a href="#/register">Create an account</a></p></div></div></div>';
    const tab = query.get('tab') || state.accountTab || 'profile';
    const validTabs = ['profile', 'orders', 'wishlist', 'addresses'];
    const activeTab = validTabs.includes(tab) ? tab : 'profile';
    state.accountTab = activeTab;
    const userOrders = state.orders.filter(function (order) { return order.userId === user.id || order.username === user.username; });
    const wishedProducts = state.wishlist.map(getProduct).filter(Boolean);
    let content = '';
    if (activeTab === 'profile') {
      content = '<div class="account-grid"><aside class="account-card"><div class="account-avatar">' + escapeHtml((user.fullName || user.username).charAt(0).toUpperCase()) + '</div><h2>' + escapeHtml(user.fullName || user.username) + '</h2><p class="small">@' + escapeHtml(user.username) + '</p><span class="status-badge ' + (user.role === 'ADMIN' ? 'status-delivered' : 'status-read') + '">' + escapeHtml(user.role) + '</span><button class="btn btn-secondary btn-full" type="button" data-action="logout" style="margin-top:20px">' + icon('logout') + 'Sign out</button></aside><div class="account-card"><h2>Profile details</h2><form data-form="profile"><div class="form-row"><div class="field"><label for="profile-name">Full name</label><input id="profile-name" name="fullName" value="' + escapeHtml(user.fullName || '') + '" required /></div><div class="field"><label for="profile-phone">Phone</label><input id="profile-phone" name="phone" type="tel" value="' + escapeHtml(user.phone || '') + '" /></div></div><div class="field"><label for="profile-email">Email</label><input id="profile-email" name="email" type="email" value="' + escapeHtml(user.email || '') + '" required /></div><button class="btn btn-primary" type="submit">Save changes</button></form><div style="margin-top:28px;padding-top:22px;border-top:1px solid var(--line)"><h3>Change password</h3><form data-form="password"><div class="field"><label for="profile-password">New password</label><input id="profile-password" name="password" type="password" minlength="8" required /></div><button class="btn btn-secondary" type="submit">Update password</button></form></div></div></div>';
    } else if (activeTab === 'orders') {
      content = '<div class="account-card"><div class="admin-panel-head"><h2>My orders</h2><span class="muted small">' + userOrders.length + ' orders</span></div>' + (userOrders.length ? '<div class="order-table-wrap"><table class="data-table"><thead><tr><th>Tracking ID</th><th>Date</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + userOrders.map(function (order) { return '<tr><td><a href="#/track-order?id=' + encodeURIComponent(order.trackingId) + '"><strong>' + escapeHtml(order.trackingId) + '</strong></a></td><td>' + formatDate(order.createdAt) + '</td><td>' + formatMoney(order.total) + '</td><td>' + statusBadge(order.status) + '</td><td><div class="confirm-order-actions"><a class="btn btn-secondary btn-sm" href="#/track-order?id=' + encodeURIComponent(order.trackingId) + '">View</a>' + (order.status === 'PLACED' ? '<button class="btn btn-danger btn-sm" type="button" data-action="cancel-order" data-id="' + order.id + '">Cancel</button>' : '') + '</div></td></tr>'; }).join('') + '</tbody></table></div>' : emptyState('package', 'No orders yet', 'When you place an order, you can follow its journey here.', 'Start shopping', 'go-store')) + '</div>';
    } else if (activeTab === 'wishlist') {
      content = '<div class="account-card"><div class="admin-panel-head"><h2>Your wishlist</h2><span class="muted small">' + wishedProducts.length + ' saved</span></div>' + (wishedProducts.length ? '<div class="product-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + wishedProducts.map(productCard).join('') + '</div>' : emptyState('heart', 'Your wishlist is waiting', 'Tap the heart on any product to keep it close.', 'Discover products', 'go-store')) + '</div>';
    } else {
      const address = user.address || {};
      content = '<div class="account-grid"><aside class="account-card"><h2>Saved address</h2>' + (address.street ? '<p class="small">' + escapeHtml(address.fullName || user.fullName) + '<br>' + escapeHtml(address.street) + '<br>' + escapeHtml(address.city) + ', ' + escapeHtml(address.state) + '<br>' + escapeHtml(address.country) + '</p><span class="status-badge status-delivered">Default address</span>' : '<p class="small muted">No saved address yet. Add one below for a quicker checkout.</p>') + '</aside><div class="account-card"><h2>Add or update address</h2><form data-form="address"><div class="field"><label for="address-label">Label</label><input id="address-label" name="label" value="' + escapeHtml(address.label || 'Home') + '" /></div><div class="field"><label for="address-street">Street</label><input id="address-street" name="street" value="' + escapeHtml(address.street || '') + '" required /></div><div class="form-row"><div class="field"><label for="address-city">City</label><input id="address-city" name="city" value="' + escapeHtml(address.city || '') + '" required /></div><div class="field"><label for="address-state">State</label><input id="address-state" name="state" value="' + escapeHtml(address.state || '') + '" required /></div></div><div class="form-row"><div class="field"><label for="address-postal">Postal code</label><input id="address-postal" name="postalCode" value="' + escapeHtml(address.postalCode || '') + '" required /></div><div class="field"><label for="address-country">Country</label><input id="address-country" name="country" value="' + escapeHtml(address.country || 'Nepal') + '" required /></div></div><button class="btn btn-primary" type="submit">Save address</button></form></div></div>';
    }
    return '<section class="account-page container"><div class="account-header"><div><span class="eyebrow">Your Ranisaiba</span><h1>Hello, ' + escapeHtml((user.fullName || user.username).split(' ')[0]) + '.</h1></div><span class="muted small">Member since ' + formatDate(user.createdAt) + '</span></div><div class="account-tabs">' + validTabs.map(function (item) { return '<button class="account-tab ' + (activeTab === item ? 'active' : '') + '" type="button" data-action="account-tab" data-tab="' + item + '">' + (item === 'profile' ? 'Profile' : item === 'orders' ? 'My orders' : item === 'wishlist' ? 'Wishlist' : 'Addresses') + '</button>'; }).join('') + '</div>' + content + '</section>';
  }

  function trackingResult(order) {
    const steps = ['PLACED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    const current = order.status === 'CANCELLED' ? -1 : steps.indexOf(order.status);
    const stepper = order.status === 'CANCELLED'
      ? '<div class="order-stepper"><div class="step current"><div class="step-dot">' + icon('x') + '</div><span>Order cancelled</span></div></div>'
      : '<div class="order-stepper">' + steps.map(function (step, index) {
        const className = index < current || order.status === 'DELIVERED' && index === steps.length - 1 ? 'completed' : index === current ? 'current' : '';
        return '<div class="step ' + className + '"><div class="step-dot">' + (index < current || order.status === 'DELIVERED' && index === steps.length - 1 ? icon('check') : index + 1) + '</div><span>' + statusLabel(step) + '</span></div>';
      }).join('') + '</div>';
    return '<div class="track-result"><div class="track-result-header"><div><span class="eyebrow">Tracking ID</span><h2>' + escapeHtml(order.trackingId) + '</h2><p>Placed ' + formatDate(order.createdAt, true) + '</p></div>' + statusBadge(order.status) + '</div>' + stepper + '<div class="track-details"><div><h3>Shipping address</h3><p>' + escapeHtml(order.shippingAddress.fullName) + '<br>' + escapeHtml(order.shippingAddress.street) + '<br>' + escapeHtml(order.shippingAddress.city) + ', ' + escapeHtml(order.shippingAddress.state) + '<br>' + escapeHtml(order.shippingAddress.country) + '</p><h3 style="margin-top:20px">Estimated delivery</h3><p>' + formatDate(order.estimatedDelivery) + '</p></div><div><h3>Status history</h3><div class="timeline">' + order.statusHistory.map(function (entry) { return '<div class="timeline-item"><strong>' + escapeHtml(statusLabel(entry.status)) + '</strong><small>' + formatDate(entry.timestamp, true) + (entry.note ? ' · ' + escapeHtml(entry.note) : '') + '</small></div>'; }).join('') + '</div></div></div><div class="tracked-items"><h3>Ordered items</h3>' + order.items.map(function (item) { return '<div class="tracked-item"><img src="' + escapeHtml(item.image || 'assets/placeholder.svg') + '" alt="" /><div><strong>' + escapeHtml(item.productName) + '</strong><small>' + escapeHtml(item.variant) + ' · Qty ' + item.quantity + '</small></div><strong>' + formatMoney(item.unitPrice * item.quantity) + '</strong></div>'; }).join('') + '</div><div class="summary-row total" style="margin-top:20px"><span>Order total</span><strong>' + formatMoney(order.total) + '</strong></div></div>';
  }

  function renderTrackOrder(query) {
    const requestedId = query.get('id') || '';
    const order = requestedId ? state.orders.find(function (entry) { return entry.trackingId.toLowerCase() === requestedId.toLowerCase(); }) : null;
    return '<section class="track-page container"><div class="breadcrumbs"><a href="#/">Home</a>' + icon('chevronRight') + '<span>Track order</span></div><span class="eyebrow">From us to you</span><h1>Track your order</h1><p>Enter your tracking ID to see where your order is and what happens next.</p><div class="track-form-card"><form class="track-form" data-form="track"><input class="input" name="trackingId" placeholder="Enter your tracking ID" aria-label="Order tracking ID" value="' + escapeHtml(requestedId) + '" required /><input class="input" name="email" type="email" placeholder="Email (optional)" aria-label="Email for verification" /><button class="btn btn-primary" type="submit">Track order ' + icon('arrowRight') + '</button></form><p class="field-hint" style="margin:10px 0 0">Use the tracking ID from your order confirmation.</p></div>' + (requestedId && !order ? '<div class="form-error">We couldn’t find that tracking ID. Check the spelling and try again.</div>' : '') + (order ? trackingResult(order) : '') + '</section>';
  }

  function renderAbout() {
    const site = content();
    return '<section class="about-hero container"><div><span class="eyebrow">' + escapeHtml(site.brandName) + '</span><h1>' + escapeHtml(site.aboutTitle) + '</h1><p>' + escapeHtml(site.aboutText) + '</p><a class="btn btn-primary" href="#/store">Explore the collection ' + icon('arrowRight') + '</a></div><img src="' + escapeHtml(site.aboutImage || 'assets/placeholder.svg') + '" alt="' + escapeHtml(site.aboutTitle) + '" /></section>';
  }

  function renderContact() {
    const site = content();
    return '<section class="page-hero container"><div class="breadcrumbs"><a href="#/">Home</a>' + icon('chevronRight') + '<span>Contact</span></div><span class="eyebrow">Say hello</span><h1>' + escapeHtml(site.contactTitle) + '</h1><p>' + escapeHtml(site.contactText) + '</p></section><div class="contact-layout container"><div class="contact-form-card"><h2>Send a message</h2><form data-form="contact"><div class="form-row"><div class="field"><label for="contact-name">Full name</label><input id="contact-name" name="name" placeholder="Your name" required /></div><div class="field"><label for="contact-email">Email</label><input id="contact-email" name="email" type="email" placeholder="you@example.com" required /></div></div><div class="form-row"><div class="field"><label for="contact-phone">Phone (optional)</label><input id="contact-phone" name="phone" type="tel" placeholder="Your phone number" /></div><div class="field"><label for="contact-subject">Subject</label><input id="contact-subject" name="subject" placeholder="How can we help?" required /></div></div><div class="field"><label for="contact-message">Message</label><textarea id="contact-message" name="message" placeholder="Tell us a little more..." required></textarea></div><button class="btn btn-primary" type="submit">Send message ' + icon('arrowRight') + '</button></form></div><aside class="contact-sidebar"><h3>' + escapeHtml(site.contactSidebarTitle) + '</h3><p>' + escapeHtml(site.contactSidebarText) + '</p><div class="contact-detail">' + icon('mapPin') + '<div><strong>Visit us</strong><p>' + escapeHtml(site.contactAddress || 'Contact details coming soon') + '</p></div></div><div class="contact-detail">' + icon('clock') + '<div><strong>Business hours</strong><p>' + escapeHtml(site.businessHours || 'Hours coming soon') + '</p></div></div>' + (site.contactEmail ? '<div class="contact-detail">' + icon('mail') + '<div><strong>Email</strong><a href="mailto:' + escapeHtml(site.contactEmail) + '">' + escapeHtml(site.contactEmail) + '</a></div></div>' : '') + (site.contactPhone ? '<div class="contact-detail">' + icon('phone') + '<div><strong>Phone</strong><a href="tel:' + escapeHtml(site.contactPhone) + '">' + escapeHtml(site.contactPhone) + '</a></div></div>' : '') + '</aside></div>';
  }

  function adminDenied() {
    const hasAdmin = state.users.some(function (entry) { return entry.role === 'ADMIN'; });
    const setupLink = hasAdmin ? '' : ' <a class="btn btn-secondary" href="#/admin-setup">Admin setup</a>';
    return '<div class="container"><div class="admin-denied"><span class="eyebrow">Admin access</span><h1>This area is protected</h1><p>Sign in with an administrator account to manage your store.</p><a class="btn btn-primary" href="#/login">Go to login ' + icon('arrowRight') + '</a>' + setupLink + '</div></div>';
  }

  function adminLayout(content, active) {
    const user = getUser();
    if (!hasAdminAccess()) return adminDenied();
    const unread = state.messages.filter(function (message) { return message.status === 'UNREAD'; }).length;
    const links = [
      { path: '/admin', label: 'Overview', icon: 'dashboard' },
      { path: '/admin/content', label: 'Site content', icon: 'edit' },
      { path: '/admin/settings', label: 'Settings', icon: 'sliders' },
      { path: '/admin/products', label: 'Products', icon: 'box' },
      { path: '/admin/orders', label: 'Orders', icon: 'clipboard' },
      { path: '/admin/messages', label: 'Messages', icon: 'message', badge: unread },
      { path: '/admin/coupons', label: 'Coupons', icon: 'tag' },
      { path: '/admin/users', label: 'Users', icon: 'users' }
    ];
    return '<section class="admin-page container"><div class="admin-header"><div><span class="eyebrow">Ranisaiba admin</span><h1>' + (active === '/admin' ? 'Good morning, ' + escapeHtml(user.fullName.split(' ')[0]) : links.find(function (link) { return link.path === active; })?.label || 'Dashboard') + '</h1></div><div class="admin-actions"><a class="btn btn-secondary btn-sm" href="#/" target="_blank">View store ' + icon('arrowRight') + '</a><button class="btn btn-ghost btn-sm" type="button" data-action="logout">' + icon('logout') + 'Sign out</button></div></div><div class="admin-layout"><aside class="admin-sidebar">' + links.map(function (link) { return '<a class="' + (active === link.path ? 'active' : '') + '" href="#' + link.path + '">' + icon(link.icon) + '<span>' + link.label + '</span>' + (link.badge ? '<span class="unread-badge">' + link.badge + '</span>' : '') + '</a>'; }).join('') + '</aside><div class="admin-content">' + content + '</div></div></section>';
  }

  function renderAdmin(path, query) {
    if (path === '/admin' || path === '/admin/') return adminLayout(renderAdminOverview(query), '/admin');
    if (path === '/admin/content') return adminLayout(renderAdminContent(), '/admin/content');
    if (path === '/admin/settings') return adminLayout(renderAdminSettings(), '/admin/settings');
    if (path === '/admin/products') return adminLayout(renderAdminProducts(query), '/admin/products');
    if (path === '/admin/orders') return adminLayout(renderAdminOrders(query), '/admin/orders');
    if (path === '/admin/messages') return adminLayout(renderAdminMessages(query), '/admin/messages');
    if (path === '/admin/coupons') return adminLayout(renderAdminCoupons(), '/admin/coupons');
    if (path === '/admin/users') return adminLayout(renderAdminUsers(), '/admin/users');
    return adminLayout(renderAdminOverview(query), '/admin');
  }

  function imageEditor(name, label, value) {
    const gallery = Array.isArray(value);
    const images = gallery ? value.filter(Boolean) : [];
    const image = gallery ? (images[0] || 'assets/placeholder.svg') : (value || 'assets/placeholder.svg');
    const rawValue = gallery ? images.join('\n') : (value || '');
    const control = gallery
      ? '<textarea class="input" name="' + escapeHtml(name) + '" data-image-gallery="true" placeholder="One image URL per line">' + escapeHtml(rawValue) + '</textarea>'
      : '<input class="input" name="' + escapeHtml(name) + '" value="' + escapeHtml(rawValue) + '" placeholder="Image URL or uploaded data" />';
    return '<div class="field"><label>' + escapeHtml(label) + '</label><div class="image-editor"><img data-image-preview="' + escapeHtml(name) + '" src="' + escapeHtml(image) + '" alt="Image preview" /><div>' + control + '<label class="btn btn-secondary btn-sm image-upload">Upload image<input type="file" accept="image/*" data-image-upload data-target="' + escapeHtml(name) + '" hidden /></label><span class="field-hint">' + (gallery ? 'Paste one image URL per line, or upload to replace the first image.' : 'Paste a URL or choose an image from your device.') + '</span></div></div></div>';
  }

  function renderAdminSettings() {
    const site = content();
    const settings = getStoreSettings();
    const currencyOptions = Object.keys(CONFIG.currencies).map(function (code) {
      const currency = CONFIG.currencies[code];
      return '<option value="' + escapeHtml(code) + '" ' + (settings.currency === code ? 'selected' : '') + '>' + escapeHtml(code + ' — ' + currency.label) + '</option>';
    }).join('');
    return '<div class="admin-panel settings-panel">' +
      '<div class="admin-panel-head"><div><h2>Store settings</h2><p class="small muted">Manage your public store profile and checkout preferences.</p></div><span class="badge badge-stock">Saved in this browser</span></div>' +
      '<form data-form="settings">' +
        '<h3>Store profile</h3>' +
        '<div class="form-row"><div class="field"><label for="settings-brand">Brand name</label><input id="settings-brand" name="brandName" value="' + escapeHtml(site.brandName) + '" required /></div><div class="field"><label for="settings-tagline">Tagline</label><input id="settings-tagline" name="tagline" value="' + escapeHtml(site.tagline) + '" /></div></div>' +
        '<div class="form-row"><div class="field"><label for="settings-email">Contact email</label><input id="settings-email" name="contactEmail" type="email" value="' + escapeHtml(site.contactEmail) + '" /></div><div class="field"><label for="settings-phone">Contact phone</label><input id="settings-phone" name="contactPhone" type="tel" value="' + escapeHtml(site.contactPhone) + '" /></div></div>' +
        '<div class="field"><label for="settings-address">Address</label><textarea id="settings-address" name="contactAddress">' + escapeHtml(site.contactAddress) + '</textarea></div>' +
        '<div class="field"><label for="settings-hours">Business hours</label><textarea id="settings-hours" name="businessHours">' + escapeHtml(site.businessHours) + '</textarea></div>' +
        '<h3>Store preferences</h3>' +
        '<div class="field"><label for="settings-currency">Display currency</label><select class="select" id="settings-currency" name="currency">' + currencyOptions + '</select><span class="field-hint">Used for prices and totals throughout the storefront and admin reports.</span></div>' +
        '<h3>Checkout & shipping</h3>' +
        '<div class="form-row"><div class="field"><label for="settings-tax">Tax rate (%)</label><input id="settings-tax" name="taxRate" type="number" min="0" max="100" step="0.01" value="' + escapeHtml(D.roundMoney(settings.taxRate * 100)) + '" required /><span class="field-hint">For example, enter 13 for 13%.</span></div><div class="field"><label for="settings-shipping">Shipping fee (NPR)</label><input id="settings-shipping" name="shippingFee" type="number" min="0" step="0.01" value="' + escapeHtml(settings.shippingFee) + '" required /></div></div>' +
        '<div class="field"><label for="settings-threshold">Free shipping threshold (NPR)</label><input id="settings-threshold" name="freeShippingThreshold" type="number" min="0" step="0.01" value="' + escapeHtml(settings.freeShippingThreshold) + '" required /><span class="field-hint">Shipping is free when the discounted subtotal reaches this amount.</span></div>' +
        '<div class="form-note">Monetary values use NPR. Changes apply to new carts and orders; existing orders keep their recorded totals.</div>' +
        '<button class="btn btn-primary" type="submit">Save settings</button>' +
      '</form></div>';
  }

  function renderAdminContent() {
    const site = content();
    const categories = state.categories || [];
    return '<div class="admin-panel"><div class="admin-panel-head"><div><h2>Website text & images</h2><p class="small muted">Changes appear on the public pages when you save.</p></div><span class="badge badge-stock">Editable content</span></div><form data-form="site-content"><div class="field"><label>Announcement bar</label><input name="announcement" value="' + escapeHtml(site.announcement) + '" /></div><h3>Home page</h3><div class="form-row"><div class="field"><label>Eyebrow</label><input name="heroEyebrow" value="' + escapeHtml(site.heroEyebrow) + '" /></div><div class="field"><label>Headline</label><input name="heroTitle" value="' + escapeHtml(site.heroTitle) + '" required /></div></div><div class="field"><label>Intro text</label><textarea name="heroText">' + escapeHtml(site.heroText) + '</textarea></div>' + imageEditor('heroImage', 'Home hero image', site.heroImage) + '<h3>About page</h3><div class="field"><label>About headline</label><input name="aboutTitle" value="' + escapeHtml(site.aboutTitle) + '" required /></div><div class="field"><label>About text</label><textarea name="aboutText">' + escapeHtml(site.aboutText) + '</textarea></div>' + imageEditor('aboutImage', 'About page image', site.aboutImage) + '<h3>Newsletter</h3><div class="form-row"><div class="field"><label>Heading</label><input name="newsletterTitle" value="' + escapeHtml(site.newsletterTitle) + '" /></div><div class="field"><label>Text</label><input name="newsletterText" value="' + escapeHtml(site.newsletterText) + '" /></div></div><h3>Contact page</h3><div class="form-row"><div class="field"><label>Contact page headline</label><input name="contactTitle" value="' + escapeHtml(site.contactTitle) + '" /></div><div class="field"><label>Contact sidebar heading</label><input name="contactSidebarTitle" value="' + escapeHtml(site.contactSidebarTitle) + '" /></div></div><div class="field"><label>Contact page intro</label><textarea name="contactText">' + escapeHtml(site.contactText) + '</textarea></div><div class="field"><label>Contact sidebar text</label><textarea name="contactSidebarText">' + escapeHtml(site.contactSidebarText) + '</textarea></div><button class="btn btn-primary" type="submit">Save website content</button></form></div>' +
      '<div class="admin-panel"><div class="admin-panel-head"><h2>Categories</h2><button class="btn btn-primary btn-sm" type="button" data-action="new-category">' + icon('plus') + 'Add category</button></div><div class="order-table-wrap"><table class="data-table"><thead><tr><th>Image</th><th>Name</th><th>Description</th><th>Products</th><th>Actions</th></tr></thead><tbody>' + (categories.length ? categories.map(function (category) { return '<tr><td><img src="' + escapeHtml(category.image || 'assets/placeholder.svg') + '" alt="" style="width:42px;height:42px;object-fit:cover;border-radius:6px" /></td><td><strong>' + escapeHtml(category.name) + '</strong></td><td>' + escapeHtml(category.description) + '</td><td>' + getCategoryCount(category.name) + '</td><td><div class="admin-table-actions"><button class="icon-btn" type="button" data-action="edit-category" data-id="' + category.id + '" aria-label="Edit category">' + icon('edit') + '</button><button class="icon-btn" type="button" data-action="delete-category" data-id="' + category.id + '" aria-label="Delete category">' + icon('trash') + '</button></div></td></tr>'; }).join('') : '<tr><td colspan="5" class="muted">No categories yet. Add one here or while creating a product.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="admin-panel"><div class="admin-panel-head"><div><h2>Content backup</h2><p class="small muted">Download your editable content, catalog, and settings, or import a previous backup. Customer orders and messages are not included.</p></div></div><div class="admin-actions"><button class="btn btn-secondary" type="button" data-action="export-content">' + icon('download') + 'Download JSON</button><label class="btn btn-secondary">Import JSON<input type="file" accept="application/json" data-import-content hidden /></label></div></div>';
  }

  function openCategoryModal(category) {
    const editing = Boolean(category);
    const item = category || { id: '', name: '', slug: '', description: '', image: 'assets/placeholder.svg' };
    modalRoot.innerHTML = '<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal-panel><div class="admin-panel-head"><h2>' + (editing ? 'Edit category' : 'Add category') + '</h2><button class="icon-btn" type="button" data-action="close-modal">' + icon('x') + '</button></div><form data-form="category-admin" data-id="' + item.id + '"><div class="field"><label>Name</label><input name="name" value="' + escapeHtml(item.name) + '" required /></div><div class="field"><label>Slug</label><input name="slug" value="' + escapeHtml(item.slug) + '" placeholder="Auto-generated if blank" /></div><div class="field"><label>Description</label><textarea name="description">' + escapeHtml(item.description) + '</textarea></div>' + imageEditor('image', 'Category image', item.image) + '<div class="modal-actions" style="margin-top:20px"><button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save category</button></div></form></div></div>';
    document.body.classList.add('modal-open');
  }

  function renderAdminOverview(query) {
    query = query || new URLSearchParams();
    const range = query.get('range') === '30' ? 30 : 7;
    const orders = state.orders;
    const validOrders = orders.filter(function (order) { return order.status !== 'CANCELLED'; });
    const revenue = validOrders.reduce(function (sum, order) { return sum + Number(order.total || 0); }, 0);
    const customers = state.users.filter(function (user) { return user.role === 'CUSTOMER'; }).length;
    const lowStock = getProducts().filter(function (product) { return product.stock <= 5; });
    const unread = state.messages.filter(function (message) { return message.status === 'UNREAD'; }).length;
    const days = [];
    const today = new Date();
    for (let index = range - 1; index >= 0; index--) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - index);
      const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
      const value = validOrders.filter(function (order) { const created = new Date(order.createdAt); return created >= date && created < next; }).reduce(function (sum, order) { return sum + Number(order.total || 0); }, 0);
      days.push({ label: new Intl.DateTimeFormat('en', range === 30 ? { day: 'numeric', month: 'short' } : { weekday: 'short' }).format(date), value: value });
    }
    const max = Math.max.apply(null, days.map(function (day) { return day.value; }).concat([1]));
    const kpis = [
      { label: 'Total revenue', value: formatMoney(revenue), icon: 'banknote' },
      { label: 'Total orders', value: orders.length, icon: 'clipboard' },
      { label: 'Customers', value: customers, icon: 'users' },
      { label: 'Low stock', value: lowStock.length, icon: 'box' },
      { label: 'Unread messages', value: unread, icon: 'message' }
    ];
    return '<div class="kpi-grid">' + kpis.map(function (kpi) { return '<div class="kpi-card"><span class="kpi-icon">' + icon(kpi.icon) + '</span><strong>' + kpi.value + '</strong><span>' + kpi.label + '</span></div>'; }).join('') + '</div>' +
      '<div class="admin-panel"><div class="admin-panel-head"><h2>Revenue · last ' + range + ' days</h2><div class="admin-actions"><a class="btn ' + (range === 7 ? 'btn-primary' : 'btn-secondary') + ' btn-sm" href="#/admin?range=7">7 days</a><a class="btn ' + (range === 30 ? 'btn-primary' : 'btn-secondary') + ' btn-sm" href="#/admin?range=30">30 days</a></div></div><div class="chart ' + (range === 30 ? 'chart-30' : '') + '">' + days.map(function (day) { return '<div class="chart-column"><div class="chart-bar" style="height:' + Math.max(4, Math.round(day.value / max * 125)) + 'px" title="' + formatMoney(day.value) + '"></div><span>' + day.label + '</span></div>'; }).join('') + '</div></div>' +
      '<div class="admin-panel"><div class="admin-panel-head"><h2>Recent orders</h2><a class="text-link" href="#/admin/orders">View all ' + icon('arrowRight') + '</a></div><div class="order-table-wrap"><table class="data-table"><thead><tr><th>Tracking ID</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead><tbody>' + orders.slice().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }).slice(0, 5).map(function (order) { return '<tr><td><a href="#/track-order?id=' + encodeURIComponent(order.trackingId) + '"><strong>' + escapeHtml(order.trackingId) + '</strong></a></td><td>' + escapeHtml(order.username || order.shippingAddress.fullName) + '</td><td>' + formatDate(order.createdAt) + '</td><td>' + formatMoney(order.total) + '</td><td>' + statusBadge(order.status) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="admin-panel"><div class="admin-panel-head"><h2>Low stock alerts</h2><a class="text-link" href="#/admin/products">Manage products ' + icon('arrowRight') + '</a></div>' + (lowStock.length ? lowStock.slice(0, 5).map(function (product) { return '<div class="tracked-item"><img src="' + escapeHtml(product.images[0]) + '" alt="" /><div><strong>' + escapeHtml(product.name) + '</strong><small>' + escapeHtml(product.sku) + '</small></div><span class="badge ' + (product.stock === 0 ? 'badge-out' : 'badge-low') + '">' + (product.stock === 0 ? 'Out of stock' : product.stock + ' left') + '</span><button class="btn btn-secondary btn-sm" type="button" data-action="edit-product" data-id="' + product.id + '">Edit</button></div>'; }).join('') : '<p class="muted">Everything is well stocked.</p>') + '</div>';
  }

  function renderAdminProducts(query) {
    const search = (query.get('q') || '').toLowerCase();
    const products = getProducts().filter(function (product) { return !search || (product.name + ' ' + product.sku + ' ' + product.category).toLowerCase().includes(search); });
    return '<div class="admin-panel"><div class="admin-panel-head"><h2>Product catalog</h2><div class="admin-actions"><form data-form="admin-product-search"><input class="input admin-search" name="q" value="' + escapeHtml(query.get('q') || '') + '" placeholder="Search products…" aria-label="Search products" /></form><button class="btn btn-primary btn-sm" type="button" data-action="new-product">' + icon('plus') + 'Add product</button></div></div><div class="order-table-wrap"><table class="data-table"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + products.map(function (product) { return '<tr><td><div style="display:flex;align-items:center;gap:9px"><img src="' + escapeHtml(product.images[0]) + '" alt="" style="width:38px;height:38px;object-fit:cover;border-radius:6px" /><div><strong>' + escapeHtml(product.name) + '</strong><br><span class="muted small">' + (product.isFeatured ? 'Featured' : 'Standard') + '</span></div></div></td><td>' + escapeHtml(product.sku) + '</td><td>' + escapeHtml(product.category) + '</td><td>' + formatMoney(product.price) + '</td><td>' + product.stock + '</td><td>' + statusBadge(product.isActive === false ? 'DRAFT' : 'DELIVERED') + '</td><td><div class="admin-table-actions"><button class="icon-btn" type="button" data-action="edit-product" data-id="' + product.id + '" aria-label="Edit product">' + icon('edit') + '</button><button class="icon-btn" type="button" data-action="toggle-product" data-id="' + product.id + '" aria-label="Toggle product status">' + icon(product.isActive === false ? 'eye' : 'eyeOff') + '</button><button class="icon-btn" type="button" data-action="delete-product" data-id="' + product.id + '" aria-label="Delete product">' + icon('trash') + '</button></div></td></tr>'; }).join('') + '</tbody></table></div></div>';
  }

  function renderAdminOrders(query) {
    const search = (query.get('q') || '').toLowerCase();
    const status = query.get('status') || '';
    const statuses = ['PLACED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
    const orders = state.orders.filter(function (order) {
      return (!status || order.status === status) && (!search || (order.trackingId + ' ' + order.username + ' ' + order.shippingAddress.fullName).toLowerCase().includes(search));
    });
    return '<div class="admin-panel"><div class="admin-panel-head"><h2>Order management</h2><div class="admin-actions"><form data-form="admin-order-search" style="display:flex;gap:7px"><input class="input admin-search" name="q" value="' + escapeHtml(query.get('q') || '') + '" placeholder="Tracking ID or customer" aria-label="Search orders" /><select class="select" name="status" aria-label="Filter order status"><option value="">All statuses</option>' + statuses.map(function (item) { return '<option value="' + item + '" ' + (status === item ? 'selected' : '') + '>' + statusLabel(item) + '</option>'; }).join('') + '</select><button class="btn btn-secondary btn-sm" type="submit">Filter</button></form><button class="btn btn-secondary btn-sm" type="button" data-action="export-orders">' + icon('download') + 'Export CSV</button></div></div><div class="order-table-wrap"><table class="data-table"><thead><tr><th>Tracking ID</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Update status</th><th>Details</th></tr></thead><tbody>' + orders.map(function (order) {
      return '<tr><td><a href="#/track-order?id=' + encodeURIComponent(order.trackingId) + '"><strong>' + escapeHtml(order.trackingId) + '</strong></a></td><td>' + escapeHtml(order.username || order.shippingAddress.fullName) + '</td><td>' + formatDate(order.createdAt) + '</td><td>' + formatMoney(order.total) + '</td><td>' + statusBadge(order.status) + '</td><td><select class="select" style="min-width:145px;min-height:35px;padding:6px" data-admin-order-status data-id="' + order.id + '">' + statuses.map(function (item) { return '<option value="' + item + '" ' + (order.status === item ? 'selected' : '') + '>' + statusLabel(item) + '</option>'; }).join('') + '</select></td><td><button class="btn btn-secondary btn-sm" type="button" data-action="view-order" data-id="' + order.id + '">View</button></td></tr>';
    }).join('') + '</tbody></table></div>' + (orders.length ? '' : '<p class="muted">No orders match these filters.</p>') + '</div>';
  }

  function openOrderModal(orderId) {
    const order = state.orders.find(function (entry) { return entry.id === orderId; });
    if (!order) return;
    const address = order.shippingAddress || {};
    const statuses = ['PLACED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
    modalRoot.innerHTML = '<div class="modal-backdrop" data-action="close-modal"><div class="modal" style="width:min(720px,100%);max-height:90vh;overflow:auto" role="dialog" aria-modal="true" data-modal-panel><div class="admin-panel-head"><div><span class="eyebrow">Order details</span><h2>' + escapeHtml(order.trackingId) + '</h2></div><button class="icon-btn" type="button" data-action="close-modal" aria-label="Close order details">' + icon('x') + '</button></div>' +
      '<div class="track-result-header"><div><p>Placed ' + formatDate(order.createdAt, true) + '</p><p>' + escapeHtml(order.username || address.fullName || 'Customer') + '</p></div>' + statusBadge(order.status) + '</div>' +
      '<div class="track-details" style="margin-top:22px"><div><h3>Customer & payment</h3><p><strong>' + escapeHtml(order.username || address.fullName || 'Customer') + '</strong><br>' + escapeHtml(order.email || '') + '<br>' + escapeHtml(address.phone || '') + '</p><p>Payment: <strong>' + escapeHtml(statusLabel(order.paymentMethod)) + '</strong><br>Status: <strong>' + escapeHtml(statusLabel(order.paymentStatus)) + '</strong></p></div><div><h3>Shipping address</h3><p>' + escapeHtml(address.fullName || '') + '<br>' + escapeHtml(address.street || '') + '<br>' + escapeHtml(address.city || '') + ', ' + escapeHtml(address.state || '') + '<br>' + escapeHtml(address.postalCode || '') + '<br>' + escapeHtml(address.country || '') + '</p></div></div>' +
      '<div class="tracked-items"><h3>Items</h3>' + order.items.map(function (item) { return '<div class="tracked-item"><img src="' + escapeHtml(item.image || 'assets/placeholder.svg') + '" alt="" /><div><strong>' + escapeHtml(item.productName) + '</strong><small>' + escapeHtml(item.variant) + ' · Qty ' + item.quantity + '</small></div><strong>' + formatMoney(item.unitPrice * item.quantity) + '</strong></div>'; }).join('') + '</div>' + summaryRows(order) +
      '<div class="track-details" style="margin-top:22px"><div><h3>Status history</h3><div class="timeline">' + (order.statusHistory || []).slice(-5).map(function (entry) { return '<div class="timeline-item"><strong>' + escapeHtml(statusLabel(entry.status)) + '</strong><small>' + formatDate(entry.timestamp, true) + (entry.note ? ' · ' + escapeHtml(entry.note) : '') + '</small></div>'; }).join('') + '</div></div><div><h3>Update status</h3><form data-form="admin-order-status" data-id="' + order.id + '"><div class="field"><label>Status</label><select class="select" name="status">' + statuses.map(function (status) { return '<option value="' + status + '" ' + (order.status === status ? 'selected' : '') + '>' + statusLabel(status) + '</option>'; }).join('') + '</select></div><div class="field"><label>Note (optional)</label><input class="input" name="note" placeholder="e.g. Dispatched via local courier" /></div><button class="btn btn-primary btn-full" type="submit">Save status update</button></form></div></div></div></div>';
    document.body.classList.add('modal-open');
  }

  function renderAdminMessages(query) {
    const filter = query.get('filter') || 'all';
    const messages = state.messages.filter(function (message) { return filter === 'all' || message.status === filter.toUpperCase(); });
    if (!messages.some(function (message) { return message.id === selectedMessageId; })) selectedMessageId = messages[0]?.id || '';
    const selected = state.messages.find(function (message) { return message.id === selectedMessageId; }) || messages[0];
    return '<div class="admin-panel"><div class="admin-panel-head"><h2>Contact inbox</h2><div class="admin-actions">' + ['all', 'unread', 'read', 'resolved'].map(function (item) { return '<a class="btn ' + (filter === item ? 'btn-primary' : 'btn-secondary') + ' btn-sm" href="#/admin/messages?filter=' + item + '">' + item.charAt(0).toUpperCase() + item.slice(1) + '</a>'; }).join('') + '</div></div><div class="message-layout"><div class="message-list">' + (messages.length ? messages.map(function (message) { return '<button class="message-list-item ' + (selected && selected.id === message.id ? 'active' : '') + '" type="button" data-action="select-message" data-id="' + message.id + '"><strong>' + escapeHtml(message.name) + ' ' + (message.status === 'UNREAD' ? '●' : '') + '</strong><small>' + escapeHtml(message.subject) + '</small><p>' + escapeHtml(message.message) + '</p></button>'; }).join('') : '<p class="muted" style="padding:12px">No messages in this view.</p>') + '</div><div class="message-viewer">' + (selected ? '<div class="admin-panel-head"><div><span class="eyebrow">' + escapeHtml(selected.email) + '</span><h2>' + escapeHtml(selected.subject) + '</h2><p class="small">From ' + escapeHtml(selected.name) + ' · ' + formatDate(selected.createdAt, true) + '</p></div>' + statusBadge(selected.status) + '</div><p class="message-body">' + escapeHtml(selected.message) + '</p>' + (selected.phone ? '<p class="small">' + icon('phone') + ' ' + escapeHtml(selected.phone) + '</p>' : '') + '<div class="admin-actions" style="margin-bottom:18px"><button class="btn btn-secondary btn-sm" type="button" data-action="message-status" data-id="' + selected.id + '" data-status="' + (selected.status === 'UNREAD' ? 'READ' : 'UNREAD') + '">Mark ' + (selected.status === 'UNREAD' ? 'read' : 'unread') + '</button><button class="btn btn-secondary btn-sm" type="button" data-action="message-status" data-id="' + selected.id + '" data-status="RESOLVED">Resolve</button><a class="btn btn-secondary btn-sm" href="mailto:' + encodeURIComponent(selected.email) + '?subject=' + encodeURIComponent('Re: ' + selected.subject) + '">' + icon('mail') + 'Reply by email</a><button class="btn btn-danger btn-sm" type="button" data-action="delete-message" data-id="' + selected.id + '">' + icon('trash') + 'Delete</button></div><form data-form="admin-notes" data-id="' + selected.id + '"><label class="field-label" for="admin-notes">Internal admin notes</label><textarea id="admin-notes" name="notes" placeholder="Add a private note…">' + escapeHtml(selected.adminNotes) + '</textarea><button class="btn btn-primary btn-sm" type="submit" style="margin-top:9px">Save notes</button></form>' : '<p class="muted">Select a message to read it.</p>') + '</div></div></div>';
  }

  function renderAdminCoupons() {
    return '<div class="admin-panel"><div class="admin-panel-head"><h2>Coupon manager</h2><button class="btn btn-primary btn-sm" type="button" data-action="new-coupon">' + icon('plus') + 'Create coupon</button></div><div class="order-table-wrap"><table class="data-table"><thead><tr><th>Code</th><th>Discount</th><th>Minimum order</th><th>Usage</th><th>Expires</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + state.coupons.map(function (coupon) { return '<tr><td><strong>' + escapeHtml(coupon.code) + '</strong></td><td>' + (coupon.discountType === 'PERCENTAGE' ? coupon.discountValue + '%' : formatMoney(coupon.discountValue)) + '</td><td>' + formatMoney(coupon.minOrderAmount) + '</td><td>' + coupon.usageCount + ' / ' + coupon.maxUses + '</td><td>' + formatDate(coupon.expiresAt) + '</td><td>' + statusBadge(coupon.isActive ? 'DELIVERED' : 'CANCELLED') + '</td><td><div class="admin-table-actions"><button class="icon-btn" type="button" data-action="edit-coupon" data-id="' + coupon.id + '" aria-label="Edit coupon">' + icon('edit') + '</button><button class="icon-btn" type="button" data-action="toggle-coupon" data-id="' + coupon.id + '" aria-label="Toggle coupon">' + icon(coupon.isActive ? 'eyeOff' : 'eye') + '</button><button class="icon-btn" type="button" data-action="delete-coupon" data-id="' + coupon.id + '" aria-label="Delete coupon">' + icon('trash') + '</button></div></td></tr>'; }).join('') + '</tbody></table></div></div>';
  }

  function renderAdminUsers() {
    return '<div class="admin-panel"><div class="admin-panel-head"><h2>User management</h2><span class="muted small">' + state.users.length + ' registered users</span></div><div class="order-table-wrap"><table class="data-table"><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th>Orders</th><th>Total spent</th><th>Actions</th></tr></thead><tbody>' + state.users.map(function (user) {
      const orders = state.orders.filter(function (order) { return order.userId === user.id; });
      const spent = orders.filter(function (order) { return order.status !== 'CANCELLED'; }).reduce(function (sum, order) { return sum + Number(order.total || 0); }, 0);
      return '<tr><td><strong>' + escapeHtml(user.fullName) + '</strong><br><span class="muted small">@' + escapeHtml(user.username) + '</span></td><td>' + escapeHtml(user.email) + '</td><td>' + '<span class="status-badge ' + (user.role === 'ADMIN' ? 'status-delivered' : 'status-read') + '">' + escapeHtml(user.role) + '</span>' + '</td><td>' + formatDate(user.createdAt) + '</td><td>' + orders.length + '</td><td>' + formatMoney(spent) + '</td><td><div class="admin-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="toggle-role" data-id="' + user.id + '">' + (user.role === 'ADMIN' ? 'Make customer' : 'Make admin') + '</button><button class="btn ' + (user.isSuspended ? 'btn-secondary' : 'btn-danger') + ' btn-sm" type="button" data-action="toggle-suspend" data-id="' + user.id + '">' + (user.isSuspended ? 'Unsuspend' : 'Suspend') + '</button></div></td></tr>';
    }).join('') + '</tbody></table></div></div>';
  }

  function openProductModal(product) {
    const editing = Boolean(product);
    const item = product || { id: '', name: '', sku: '', category: '', price: '', compareAtPrice: null, stock: 0, slug: '', description: '', shortDescription: '', images: ['assets/placeholder.svg'], variants: ['Default'], variantAdjustments: {}, specifications: {}, isFeatured: false, isActive: true };
    const categories = state.categories || [];
    modalRoot.innerHTML = '<div class="modal-backdrop" data-action="close-modal"><div class="modal" style="width:min(650px,100%);max-height:90vh;overflow:auto" role="dialog" aria-modal="true" data-modal-panel><div class="admin-panel-head"><h2>' + (editing ? 'Edit product' : 'Add a product') + '</h2><button class="icon-btn" type="button" data-action="close-modal">' + icon('x') + '</button></div><form data-form="product" data-id="' + item.id + '"><div class="form-row"><div class="field"><label>Name</label><input name="name" value="' + escapeHtml(item.name) + '" required /></div><div class="field"><label>SKU</label><input name="sku" value="' + escapeHtml(item.sku) + '" required /></div></div><div class="form-row"><div class="field"><label>Category</label><input name="category" list="category-options" value="' + escapeHtml(item.category) + '" placeholder="Choose or type a category" required /><datalist id="category-options">' + categories.map(function (category) { return '<option value="' + escapeHtml(category.name) + '"></option>'; }).join('') + '</datalist></div><div class="field"><label>Slug</label><input name="slug" value="' + escapeHtml(item.slug) + '" placeholder="Auto-generated if blank" /></div></div><div class="form-row"><div class="field"><label>Price (' + escapeHtml(CONFIG.baseCurrency) + ')</label><input name="price" type="number" min="0" step="any" value="' + escapeHtml(item.price) + '" required /></div><div class="field"><label>Compare-at price</label><input name="compareAtPrice" type="number" min="0" step="any" value="' + escapeHtml(item.compareAtPrice || '') + '" /></div></div><div class="form-row"><div class="field"><label>Stock</label><input name="stock" type="number" min="0" step="1" value="' + escapeHtml(item.stock) + '" required /></div><div class="field"><label>Variants (comma separated)</label><input name="variants" value="' + escapeHtml((item.variants || []).join(', ')) + '" /></div></div><div class="field"><label>Short description</label><input name="shortDescription" value="' + escapeHtml(item.shortDescription) + '" /></div><div class="field"><label>Full description</label><textarea name="description" required>' + escapeHtml(item.description) + '</textarea></div>' + imageEditor('images', 'Product images', item.images) + '<div class="form-row"><label class="checkbox"><input type="checkbox" name="isFeatured" ' + (item.isFeatured ? 'checked' : '') + ' /> Featured</label><label class="checkbox"><input type="checkbox" name="isActive" ' + (item.isActive !== false ? 'checked' : '') + ' /> Active</label></div><div class="modal-actions" style="margin-top:20px"><button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save product</button></div></form></div></div>';
    document.body.classList.add('modal-open');
  }

  function openCouponModal(coupon) {
    const editing = Boolean(coupon);
    const item = coupon || { id: '', code: '', discountType: 'PERCENTAGE', discountValue: '', minOrderAmount: 0, maxUses: 100, usageCount: 0, expiresAt: '2027-12-31', isActive: true };
    modalRoot.innerHTML = '<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" data-modal-panel><div class="admin-panel-head"><h2>' + (editing ? 'Edit coupon' : 'Create coupon') + '</h2><button class="icon-btn" type="button" data-action="close-modal">' + icon('x') + '</button></div><form data-form="coupon-admin" data-id="' + item.id + '"><div class="field"><label>Code</label><input name="code" value="' + escapeHtml(item.code) + '" placeholder="Your coupon code" required /></div><div class="form-row"><div class="field"><label>Type</label><select name="discountType"><option value="PERCENTAGE" ' + (item.discountType === 'PERCENTAGE' ? 'selected' : '') + '>Percentage</option><option value="FIXED" ' + (item.discountType === 'FIXED' ? 'selected' : '') + '>Fixed amount</option></select></div><div class="field"><label>Value</label><input name="discountValue" type="number" min="0" step="any" value="' + escapeHtml(item.discountValue) + '" required /></div></div><div class="form-row"><div class="field"><label>Minimum order (' + escapeHtml(CONFIG.baseCurrency) + ')</label><input name="minOrderAmount" type="number" min="0" step="any" value="' + escapeHtml(item.minOrderAmount) + '" /></div><div class="field"><label>Maximum uses</label><input name="maxUses" type="number" min="1" value="' + escapeHtml(item.maxUses) + '" /></div></div><div class="field"><label>Expiry date</label><input name="expiresAt" type="date" value="' + escapeHtml(item.expiresAt) + '" required /></div><label class="checkbox"><input type="checkbox" name="isActive" ' + (item.isActive ? 'checked' : '') + ' /> Active</label><div class="modal-actions" style="margin-top:22px"><button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save coupon</button></div></form></div></div>';
    document.body.classList.add('modal-open');
  }

  function showFormError(form, message) {
    let error = form.querySelector('.form-error');
    if (!error) {
      error = document.createElement('div');
      error.className = 'form-error';
      form.prepend(error);
    }
    error.textContent = message;
    error.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function filtersToQuery(filters) {
    const params = new URLSearchParams();
    ['q', 'category', 'min', 'max'].forEach(function (key) { if (filters[key] !== '' && filters[key] != null) params.set(key, filters[key]); });
    if (filters.inStock) params.set('inStock', 'true');
    if (Number(filters.rating) > 0) params.set('rating', filters.rating);
    if (filters.sort && filters.sort !== 'featured') params.set('sort', filters.sort);
    const result = params.toString();
    return result ? '?' + result : '';
  }

  function navigateStoreFilters(filters) {
    state.storeFilters = { ...filters };
    state.storeLimit = 8;
    saveState();
    navigate('/store' + filtersToQuery(filters));
  }

  function renderSearchSuggestions(value) {
    const container = document.getElementById('search-suggestions');
    if (!container) return;
    const query = String(value || '').trim().toLowerCase();
    if (!query) { container.innerHTML = ''; return; }
    const matches = getProducts().filter(function (product) { return product.isActive !== false && (product.name + ' ' + product.category + ' ' + product.sku).toLowerCase().includes(query); }).slice(0, 5);
    container.innerHTML = matches.length ? '<div class="search-suggestions">' + matches.map(function (product) { return '<a class="search-suggestion" href="#/product/' + encodeURIComponent(product.slug) + '"><img src="' + escapeHtml(product.images[0]) + '" alt="" /><div><strong>' + escapeHtml(product.name) + '</strong><small>' + escapeHtml(product.category) + ' · ' + formatMoney(product.price) + '</small></div></a>'; }).join('') + '</div>' : '<div class="search-suggestions"><p class="small muted" style="padding:10px;margin:0">No matching products</p></div>';
  }

  function updateOrderStatus(orderId, newStatus, note) {
    const order = state.orders.find(function (entry) { return entry.id === orderId; });
    if (!order) return;
    order.status = newStatus;
    order.statusHistory.push({ status: newStatus, note: note || 'Status updated by admin', updatedBy: getUser()?.username || 'admin', timestamp: new Date().toISOString() });
    saveState();
    renderRoute(true);
    toast('Order ' + order.trackingId + ' updated to ' + statusLabel(newStatus) + '.');
  }

  function exportContent() {
    const backup = {
      siteContent: content(),
      settings: getStoreSettings(),
      categories: state.categories || [],
      products: state.products || [],
      coupons: state.coupons || []
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'content.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast('Content and settings backup downloaded.');
  }

  function exportOrdersCSV() {
    const rows = [['Tracking ID', 'Customer', 'Email', 'Date', 'Status', 'Total (' + CONFIG.baseCurrency + ')', 'Payment method']];
    state.orders.forEach(function (order) {
      rows.push([order.trackingId, order.username || order.shippingAddress.fullName, order.email || '', order.createdAt, order.status, order.total, order.paymentMethod]);
    });
    const csv = rows.map(function (row) { return row.map(function (cell) { return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ranisaiba-orders.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast('Order report exported.');
  }

  function executeConfirmation() {
    const confirmation = pendingConfirmation;
    if (!confirmation) return;
    if (confirmation.action === 'cancel-order') {
      const order = state.orders.find(function (entry) { return entry.id === confirmation.id; });
      if (order && order.status === 'PLACED') {
        order.status = 'CANCELLED';
        order.statusHistory.push({ status: 'CANCELLED', note: 'Cancelled by customer', updatedBy: getUser()?.username || 'customer', timestamp: new Date().toISOString() });
        saveState();
        toast('Order cancelled.');
      }
    } else if (confirmation.action === 'admin-status') {
      updateOrderStatus(confirmation.id, confirmation.newStatus, confirmation.note || 'Cancelled by admin');
    } else if (confirmation.action === 'delete-message') {
      state.messages = state.messages.filter(function (message) { return message.id !== confirmation.id; });
      selectedMessageId = state.messages[0]?.id || '';
      state.selectedMessageId = selectedMessageId;
      saveState();
      toast('Message deleted.');
    } else if (confirmation.action === 'delete-category') {
      const category = state.categories.find(function (entry) { return entry.id === confirmation.id; });
      if (category && getProducts().some(function (product) { return product.category === category.name; })) {
        toast('Reassign this category’s products before deleting it.', 'error');
      } else {
        state.categories = state.categories.filter(function (entry) { return entry.id !== confirmation.id; });
        saveState();
        toast('Category deleted.');
      }
    } else if (confirmation.action === 'delete-product') {
      const product = getProduct(confirmation.id);
      state.products = state.products.filter(function (item) { return item.id !== confirmation.id; });
      state.cart = state.cart.filter(function (line) { return line.productId !== confirmation.id; });
      state.wishlist = state.wishlist.filter(function (id) { return id !== confirmation.id; });
      saveState();
      toast((product ? product.name : 'Product') + ' deleted.');
    } else if (confirmation.action === 'delete-coupon') {
      const coupon = state.coupons.find(function (entry) { return entry.id === confirmation.id; });
      state.coupons = state.coupons.filter(function (entry) { return entry.id !== confirmation.id; });
      if (coupon && state.cartCoupon === coupon.code) state.cartCoupon = '';
      saveState();
      toast('Coupon deleted.');
    }
    closeModal();
    renderHeader();
    renderCartDrawer();
    renderRoute(true);
  }

  document.addEventListener('click', function (event) {
    const actionElement = event.target.closest('[data-action]');
    if (!actionElement) {
      if (!event.target.closest('.user-menu-wrap')) document.getElementById('user-menu')?.classList.add('hidden');
      return;
    }
    if (actionElement.classList.contains('modal-backdrop') && event.target.closest('[data-modal-panel]')) return;
    const action = actionElement.getAttribute('data-action');
    const id = actionElement.getAttribute('data-id');
    const variant = actionElement.getAttribute('data-variant');
    if (action !== 'close-cart' || actionElement.tagName !== 'A') event.preventDefault();

    switch (action) {
      case 'toggle-user-menu': document.getElementById('user-menu')?.classList.toggle('hidden'); break;
      case 'toggle-mobile-menu': document.getElementById('mobile-nav')?.classList.toggle('open'); break;
      case 'open-cart': openCart(); break;
      case 'close-cart': closeCart(); break;
      case 'close-modal': closeModal(); break;
      case 'confirm-action': executeConfirmation(); break;
      case 'go-home': navigate('/'); break;
      case 'go-store': navigate('/store'); break;
      case 'go-track': navigate('/track-order'); break;
      case 'add-to-cart': {
        const select = document.getElementById('product-variant');
        const selectedVariant = select && select.getAttribute('data-product-id') === id ? select.value : undefined;
        const quantityElement = document.getElementById('product-quantity');
        const quantity = quantityElement && select && select.getAttribute('data-product-id') === id ? Number(quantityElement.textContent) : 1;
        addToCart(id, selectedVariant, quantity);
        break;
      }
      case 'buy-now': {
        const select = document.getElementById('product-variant');
        const selectedVariant = select && select.getAttribute('data-product-id') === id ? select.value : undefined;
        const quantityElement = document.getElementById('product-quantity');
        const quantity = quantityElement && select && select.getAttribute('data-product-id') === id ? Number(quantityElement.textContent) : 1;
        if (addToCart(id, selectedVariant, quantity)) navigate('/checkout');
        break;
      }
      case 'toggle-wishlist': toggleWishlist(id); break;
      case 'cart-qty': updateCartQuantity(id, variant, Number(actionElement.getAttribute('data-delta'))); break;
      case 'remove-cart': removeFromCart(id, variant); break;
      case 'remove-coupon': state.cartCoupon = ''; saveState(); renderRoute(true); toast('Coupon removed.'); break;
      case 'clear-filters': state.storeFilters = { category: '', min: '', max: '', inStock: false, rating: 0, sort: 'featured' }; state.storeLimit = 8; saveState(); navigate('/store'); break;
      case 'set-category': {
        const filters = { ...(state.storeFilters || {}) };
        filters.category = actionElement.getAttribute('data-category') || '';
        navigateStoreFilters(filters);
        break;
      }
      case 'remove-filter': {
        const filters = { ...(state.storeFilters || {}) };
        const key = actionElement.getAttribute('data-filter');
        filters[key] = key === 'inStock' ? false : key === 'rating' ? 0 : '';
        navigateStoreFilters(filters);
        break;
      }
      case 'load-more': state.storeLimit = (state.storeLimit || 8) + 8; renderRoute(true); break;
      case 'toggle-filters': document.getElementById('store-filters')?.classList.toggle('mobile-open'); break;
      case 'gallery-thumb': {
        selectedGallery = Number(actionElement.getAttribute('data-index')) || 0;
        const mainImage = document.getElementById('gallery-main-image');
        if (mainImage) mainImage.src = actionElement.getAttribute('data-image');
        document.querySelectorAll('.gallery-thumb').forEach(function (thumb) { thumb.classList.toggle('active', thumb === actionElement); });
        break;
      }
      case 'product-qty': {
        const product = getProductBySlug(parseRoute().path.slice('/product/'.length));
        const next = Math.max(1, Math.min(product ? product.stock : 99, productQuantity + Number(actionElement.getAttribute('data-delta'))));
        productQuantity = next;
        const quantityElement = document.getElementById('product-quantity');
        if (quantityElement) quantityElement.textContent = next;
        break;
      }
      case 'toggle-password': {
        const input = document.getElementById(actionElement.getAttribute('data-target'));
        if (input) { input.type = input.type === 'password' ? 'text' : 'password'; actionElement.innerHTML = icon(input.type === 'password' ? 'eye' : 'eyeOff'); }
        break;
      }
      case 'account-tab': state.accountTab = actionElement.getAttribute('data-tab'); saveState(); navigate('/account?tab=' + state.accountTab); break;
      case 'logout': state.user = null; saveState(); closeCart(); navigate('/'); toast('You have been signed out.'); break;
      case 'cancel-order': openConfirm('cancel-order', id, 'Cancel order?', 'This will cancel the order and add a cancellation note to its tracking history.'); break;
      case 'new-category': openCategoryModal(null); break;
      case 'edit-category': openCategoryModal(state.categories.find(function (category) { return category.id === id; })); break;
      case 'delete-category': { const category = state.categories.find(function (entry) { return entry.id === id; }); if (category) openConfirm('delete-category', id, 'Delete category?', 'Delete ' + category.name + '? Categories with products must be reassigned first.'); break; }
      case 'export-content': exportContent(); break;
      case 'new-product': openProductModal(null); break;
      case 'edit-product': openProductModal(getProduct(id)); break;
      case 'toggle-product': {
        const product = getProduct(id);
        if (product) { product.isActive = product.isActive === false; saveState(); renderRoute(true); toast('Product status updated.'); }
        break;
      }
      case 'delete-product': { const product = getProduct(id); if (product) openConfirm('delete-product', id, 'Delete product?', 'Remove ' + product.name + ' from the catalog? This cannot be undone.'); break; }
      case 'new-coupon': openCouponModal(null); break;
      case 'edit-coupon': openCouponModal(state.coupons.find(function (coupon) { return coupon.id === id; })); break;
      case 'toggle-coupon': { const coupon = state.coupons.find(function (entry) { return entry.id === id; }); if (coupon) { coupon.isActive = !coupon.isActive; saveState(); renderRoute(true); toast('Coupon status updated.'); } break; }
      case 'delete-coupon': { const coupon = state.coupons.find(function (entry) { return entry.id === id; }); if (coupon) openConfirm('delete-coupon', id, 'Delete coupon?', 'Delete ' + coupon.code + '? Customers will no longer be able to use it.'); break; }
      case 'select-message': selectedMessageId = id; state.selectedMessageId = id; saveState(); renderRoute(true); break;
      case 'message-status': { const message = state.messages.find(function (entry) { return entry.id === id; }); if (message) { message.status = actionElement.getAttribute('data-status'); saveState(); renderRoute(true); toast('Message marked ' + message.status.toLowerCase() + '.'); } break; }
      case 'delete-message': openConfirm('delete-message', id, 'Delete message?', 'Permanently delete this contact message and its internal notes?'); break;
      case 'view-order': openOrderModal(id); break;
      case 'export-orders': exportOrdersCSV(); break;
      case 'toggle-role': {
        if (!hasAdminAccess()) { toast('Administrator access required.', 'error'); break; }
        const currentUser = getUser();
        const user = state.users.find(function (entry) { return entry.id === id; });
        if (user) {
          if (user.id === currentUser.id && user.role === 'ADMIN') { toast('You cannot demote your own admin account.', 'error'); break; }
          user.role = user.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN';
          saveState(); renderRoute(true); toast('User role updated.');
        }
        break;
      }
      case 'toggle-suspend': { const user = state.users.find(function (entry) { return entry.id === id; }); if (user) { if (user.id === getUser()?.id) { toast('You cannot suspend your own account.', 'error'); break; } user.isSuspended = !user.isSuspended; saveState(); renderRoute(true); toast('User status updated.'); } break; }
      default: break;
    }
  });

  document.addEventListener('submit', async function (event) {
    const form = event.target.closest('form[data-form]');
    if (!form) return;
    event.preventDefault();
    const type = form.getAttribute('data-form');
    const data = new FormData(form);
    const value = function (key) { return String(data.get(key) || '').trim(); };

    if (type === 'newsletter') {
      const email = value('email').toLowerCase();
      if (!state.newsletter.includes(email)) state.newsletter.push(email);
      saveState(); form.reset(); toast('You’re on the list. Welcome to Ranisaiba!');
    } else if (type === 'admin-setup') {
      if (state.users.some(function (user) { return user.role === 'ADMIN'; })) { showFormError(form, 'An administrator account already exists. Please sign in.'); return; }
      const username = value('username').toLowerCase();
      const email = value('email').toLowerCase();
      if (!value('fullName') || !username || !email) { showFormError(form, 'Enter your name, username, and email.'); return; }
      if (value('password').length < 8) { showFormError(form, 'Choose a password with at least 8 characters.'); return; }
      if (state.users.some(function (user) { return String(user.username || '').toLowerCase() === username || String(user.email || '').toLowerCase() === email; })) { showFormError(form, 'That username or email is already in use.'); return; }
      const passwordFields = await makePasswordFields(value('password'));
      if (!passwordFields) { showFormError(form, 'Secure password storage requires localhost or HTTPS. Please use a secure local server.'); return; }
      const user = { id: 'u-' + Date.now(), username: username, email: email, fullName: value('fullName'), phone: '', role: 'ADMIN', isSuspended: false, createdAt: new Date().toISOString(), requiresPasswordSetup: false, ...passwordFields };
      state.users.push(user);
      state.user = publicUser(user);
      saveState();
      navigate('/admin/content');
      toast('Admin account created. You can now edit your website.');
    } else if (type === 'login') {
      const username = value('username').toLowerCase();
      const user = state.users.find(function (entry) { return entry.username.toLowerCase() === username; });
      if (!user || user.requiresPasswordSetup) { showFormError(form, 'Username or password is incorrect. Check your username and password.'); return; }
      let verification;
      try { verification = await verifyPassword(user, value('password')); }
      catch (error) { verification = { match: false, unavailable: true }; }
      if (!verification.match) { showFormError(form, verification.unavailable ? 'Secure password verification requires localhost or HTTPS.' : 'Username or password is incorrect. Check your username and password.'); return; }
      if (user.isSuspended) { showFormError(form, 'This account is suspended. Please contact support.'); return; }
      state.user = publicUser(user); saveState(); navigate('/account'); toast('Welcome back, ' + (user.fullName || user.username) + '!');
    } else if (type === 'register') {
      const username = value('username').toLowerCase();
      const email = value('email').toLowerCase();
      if (value('password').length < 8) { showFormError(form, 'Choose a password with at least 8 characters.'); return; }
      if (state.users.some(function (user) { return user.username.toLowerCase() === username; })) { showFormError(form, 'That username is already taken.'); return; }
      if (state.users.some(function (user) { return user.email.toLowerCase() === email; })) { showFormError(form, 'An account with that email already exists.'); return; }
      // Public registration never accepts a role from the form; it is always CUSTOMER.
      const passwordFields = await makePasswordFields(value('password'));
      if (!passwordFields) { showFormError(form, 'Secure password storage requires localhost or HTTPS. Please use a secure local server.'); return; }
      const user = { id: 'u-' + Date.now(), username: username, email: email, fullName: value('fullName'), phone: '', role: 'CUSTOMER', isSuspended: false, createdAt: new Date().toISOString(), ...passwordFields };
      state.users.push(user); state.user = publicUser(user); saveState(); navigate('/account'); toast('Your customer account is ready. Welcome!');
    } else if (type === 'profile') {
      const user = getUser(); if (!user) return;
      const email = value('email').toLowerCase();
      if (state.users.some(function (entry) { return entry.id !== user.id && entry.email.toLowerCase() === email; })) { showFormError(form, 'That email is already in use.'); return; }
      Object.assign(user, { fullName: value('fullName'), email: email, phone: value('phone') });
      state.user = publicUser(user); saveState(); renderRoute(true); toast('Profile updated.');
    } else if (type === 'password') {
      const user = getUser(); if (!user) return;
      if (value('password').length < 8) { showFormError(form, 'Your new password must be at least 8 characters.'); return; }
      const passwordFields = await makePasswordFields(value('password'));
      if (!passwordFields) { showFormError(form, 'Secure password storage requires localhost or HTTPS. Please use a secure local server.'); return; }
      Object.assign(user, passwordFields);
      user.requiresPasswordSetup = false;
      saveState(); form.reset(); toast('Password updated.');
    } else if (type === 'address') {
      const user = getUser(); if (!user) return;
      user.address = { label: value('label') || 'Home', fullName: user.fullName, phone: user.phone || '', street: value('street'), city: value('city'), state: value('state'), postalCode: value('postalCode'), country: value('country') || 'Nepal', isDefault: true };
      saveState(); renderRoute(true); toast('Address saved.');
    } else if (type === 'review') {
      const user = getUser(); if (!user) { navigate('/login'); return; }
      const productId = form.getAttribute('data-product-id');
      if (state.reviews.some(function (review) { return review.productId === productId && review.userId === user.id; })) { showFormError(form, 'You have already reviewed this product.'); return; }
      state.reviews.push({ id: 'r-' + Date.now(), productId: productId, userId: user.id, username: user.username, rating: Number(value('rating')), comment: value('comment'), createdAt: new Date().toISOString() });
      saveState(); renderRoute(true); toast('Thank you for your review.');
    } else if (type === 'coupon') {
      const code = value('coupon').toUpperCase();
      const check = validateCoupon(code, getTotals().subtotal);
      if (!check.coupon) { toast(check.error || 'Enter a coupon code.', 'error'); return; }
      state.cartCoupon = check.coupon.code; saveState(); renderRoute(true); toast(check.coupon.code + ' applied to your order.');
    } else if (type === 'price-filter') {
      const filters = { ...(state.storeFilters || {}) };
      filters.min = value('min'); filters.max = value('max');
      if (filters.min !== '' && filters.max !== '' && Number(filters.min) > Number(filters.max)) { toast('Minimum price cannot be greater than maximum price.', 'error'); return; }
      navigateStoreFilters(filters);
    } else if (type === 'track') {
      const trackingId = value('trackingId').toUpperCase();
      const order = state.orders.find(function (entry) { return entry.trackingId.toUpperCase() === trackingId; });
      if (!order) { toast('We could not find that tracking ID.', 'error'); return; }
      const email = value('email').toLowerCase();
      if (email && order.email && order.email.toLowerCase() !== email) { toast('The email does not match this order.', 'error'); return; }
      navigate('/track-order?id=' + encodeURIComponent(order.trackingId));
    } else if (type === 'checkout') {
      const items = getCartItems();
      if (!items.length) { toast('Your cart is empty.', 'error'); return; }
      const required = ['fullName', 'email', 'street', 'city', 'state', 'postalCode', 'country'];
      if (required.some(function (key) { return !value(key); })) { showFormError(form, 'Please complete all required shipping fields.'); return; }
      for (const item of items) {
        const product = getProduct(item.productId);
        if (!product || product.stock < item.quantity) { showFormError(form, item.productName + ' no longer has enough stock. Please update your cart.'); return; }
      }
      const totals = getTotals();
      const couponCheck = validateCoupon(state.cartCoupon, totals.subtotal);
      if (state.cartCoupon && !couponCheck.coupon) { showFormError(form, couponCheck.error || 'This coupon is no longer valid.'); return; }
      const trackingId = 'ORD-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000));
      const user = getUser();
      const paymentMethod = value('paymentMethod') || 'COD';
      const order = {
        id: 'order-' + trackingId, trackingId: trackingId, userId: user?.id || 'guest', username: user?.username || value('email'), email: value('email').toLowerCase(), status: 'PLACED', items: items,
        subtotal: totals.subtotal, discount: totals.discount, shippingFee: totals.shippingFee, tax: totals.tax, taxRate: totals.taxRate, total: totals.total,
        couponCode: couponCheck.coupon ? couponCheck.coupon.code : null, paymentMethod: paymentMethod, paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'MOCK_PAID',
        shippingAddress: { fullName: value('fullName'), phone: value('phone'), street: value('street'), city: value('city'), state: value('state'), postalCode: value('postalCode'), country: value('country') },
        estimatedDelivery: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10), createdAt: new Date().toISOString(),
        statusHistory: [{ status: 'PLACED', note: 'Order received', updatedBy: 'system', timestamp: new Date().toISOString() }]
      };
      items.forEach(function (item) { const product = getProduct(item.productId); product.stock -= item.quantity; });
      if (couponCheck.coupon) couponCheck.coupon.usageCount = (Number(couponCheck.coupon.usageCount) || 0) + 1;
      state.orders.push(order); state.cart = []; state.cartCoupon = '';
      if (user) { user.address = { ...order.shippingAddress, label: 'Home', isDefault: true }; state.user = publicUser(user); }
      saveState(); renderHeader(); renderCartDrawer(); navigate('/order-confirmation/' + encodeURIComponent(trackingId)); toast('Order placed successfully!');
    } else if (type === 'contact') {
      const now = Date.now();
      state.contactTimes = (state.contactTimes || []).filter(function (timestamp) { return now - timestamp < 60000; });
      if (state.contactTimes.length >= 5) { toast('Please wait a minute before sending another message.', 'error'); return; }
      state.contactTimes.push(now);
      const message = { id: 'm-' + Date.now(), name: value('name'), email: value('email').toLowerCase(), phone: value('phone'), subject: value('subject'), message: value('message'), status: 'UNREAD', adminNotes: '', createdAt: new Date().toISOString() };
      state.messages.unshift(message); saveState(); form.reset(); toast('Message sent. We’ll be in touch soon!');
      const success = document.createElement('div'); success.className = 'form-success'; success.textContent = 'Thanks for reaching out — your message has been saved.'; form.prepend(success);
    } else if (type === 'admin-product-search') {
      navigate('/admin/products' + (value('q') ? '?q=' + encodeURIComponent(value('q')) : ''));
    } else if (type === 'admin-order-search') {
      const params = new URLSearchParams(); if (value('q')) params.set('q', value('q')); if (value('status')) params.set('status', value('status')); navigate('/admin/orders' + (params.toString() ? '?' + params.toString() : ''));
    } else if (type === 'settings') {
      if (!hasAdminAccess()) { showFormError(form, 'Administrator access is required to change store settings.'); return; }
      const taxPercent = Number(value('taxRate'));
      const shippingFee = Number(value('shippingFee'));
      const freeShippingThreshold = Number(value('freeShippingThreshold'));
      const currency = value('currency');
      if (!value('brandName')) { showFormError(form, 'Enter a brand name.'); return; }
      if (!CONFIG.currencies[currency]) { showFormError(form, 'Choose a valid display currency.'); return; }
      if (value('taxRate') === '' || !Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100 || value('shippingFee') === '' || !Number.isFinite(shippingFee) || shippingFee < 0 || value('freeShippingThreshold') === '' || !Number.isFinite(freeShippingThreshold) || freeShippingThreshold < 0) {
        showFormError(form, 'Enter a tax rate from 0 to 100 and non-negative shipping amounts.');
        return;
      }
      state.siteContent = {
        ...content(),
        brandName: value('brandName'),
        tagline: value('tagline'),
        contactEmail: value('contactEmail'),
        contactPhone: value('contactPhone'),
        contactAddress: value('contactAddress'),
        businessHours: value('businessHours')
      };
      state.currency = currency;
      state.settings = {
        ...getStoreSettings(),
        currency: currency,
        taxRate: taxPercent / 100,
        shippingFee: shippingFee,
        freeShippingThreshold: freeShippingThreshold
      };
      saveState();
      renderRoute(true);
      toast('Store settings saved.');
    } else if (type === 'site-content') {
      state.siteContent = { ...content() };
      ['announcement', 'heroEyebrow', 'heroTitle', 'heroText', 'heroImage', 'aboutTitle', 'aboutText', 'aboutImage', 'newsletterTitle', 'newsletterText', 'contactTitle', 'contactText', 'contactSidebarTitle', 'contactSidebarText'].forEach(function (key) {
        state.siteContent[key] = value(key);
      });
      // Older backups and integrations may still submit profile fields here.
      // Only update fields that are present; the Settings form owns them now.
      ['brandName', 'tagline', 'contactEmail', 'contactPhone', 'contactAddress', 'businessHours'].forEach(function (key) {
        if (data.get(key) !== null) state.siteContent[key] = value(key);
      });
      saveState();
      renderRoute(true);
      toast('Website text and images updated.');
    } else if (type === 'category-admin') {
      const id = form.getAttribute('data-id');
      const existing = state.categories.find(function (category) { return category.id === id; });
      const name = value('name');
      if (state.categories.some(function (category) { return category.name.toLowerCase() === name.toLowerCase() && category.id !== id; })) { showFormError(form, 'That category already exists.'); return; }
      const category = existing || { id: 'cat-' + Date.now() };
      const oldName = category.name;
      Object.assign(category, { name: name, slug: value('slug') || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), description: value('description'), image: value('image') || 'assets/placeholder.svg' });
      if (oldName && oldName !== name) state.products.forEach(function (product) { if (product.category === oldName) product.category = name; });
      if (!existing) state.categories.push(category);
      saveState(); closeModal(); renderRoute(true); toast(existing ? 'Category updated.' : 'Category added.');
    } else if (type === 'product') {
      const id = form.getAttribute('data-id');
      const existing = state.products.find(function (product) { return product.id === id; });
      const name = value('name');
      const sku = value('sku');
      const slug = value('slug') || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (state.products.some(function (product) { return product.slug === slug && product.id !== id; })) { showFormError(form, 'That product slug is already in use.'); return; }
      if (!sku || state.products.some(function (product) { return String(product.sku).toLowerCase() === sku.toLowerCase() && product.id !== id; })) { showFormError(form, 'Enter a unique SKU for this product.'); return; }
      const price = Number(value('price'));
      const stock = Number(value('stock'));
      const compareAtPrice = value('compareAtPrice') ? Number(value('compareAtPrice')) : null;
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 || (compareAtPrice !== null && (!Number.isFinite(compareAtPrice) || compareAtPrice < 0))) { showFormError(form, 'Price must be non-negative and stock must be a non-negative whole number.'); return; }
      const product = existing || { id: 'p-' + Date.now(), createdAt: new Date().toISOString().slice(0, 10), variants: ['Default'], variantAdjustments: {}, specifications: {}, compareAtPrice: null };
      const categoryName = value('category');
      if (!name || !categoryName || !value('description')) { showFormError(form, 'Name, category, and full description are required.'); return; }
      const variants = value('variants') ? value('variants').split(',').map(function (variant) { return variant.trim(); }).filter(Boolean) : ['Default'];
      const images = value('images') ? value('images').split(/\r?\n/).map(function (image) { return image.trim(); }).filter(Boolean) : [value('image') || 'assets/placeholder.svg'];
      Object.assign(product, { name: name, sku: sku, slug: slug, category: categoryName, price: price, compareAtPrice: compareAtPrice, stock: stock, variants: variants, shortDescription: value('shortDescription'), description: value('description'), images: images.length ? images : ['assets/placeholder.svg'], isFeatured: data.get('isFeatured') === 'on', isActive: data.get('isActive') === 'on' });
      if (!state.categories.some(function (category) { return category.name.toLowerCase() === categoryName.toLowerCase(); })) {
        state.categories.push({ id: 'cat-' + Date.now(), name: categoryName, slug: categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), description: '', image: product.images[0] });
      }
      if (!existing) state.products.push(product);
      saveState(); closeModal(); renderRoute(true); toast(existing ? 'Product updated.' : 'Product added to the catalog.');
    } else if (type === 'coupon-admin') {
      const id = form.getAttribute('data-id');
      const existing = state.coupons.find(function (coupon) { return coupon.id === id; });
      const code = value('code').toUpperCase();
      if (state.coupons.some(function (coupon) { return coupon.code === code && coupon.id !== id; })) { showFormError(form, 'That coupon code already exists.'); return; }
      const coupon = existing || { id: 'c-' + Date.now(), usageCount: 0 };
      Object.assign(coupon, { code: code, discountType: value('discountType'), discountValue: Number(value('discountValue')), minOrderAmount: Number(value('minOrderAmount')), maxUses: Number(value('maxUses')), expiresAt: value('expiresAt'), isActive: data.get('isActive') === 'on' });
      if (!existing) state.coupons.push(coupon);
      saveState(); closeModal(); renderRoute(true); toast(existing ? 'Coupon updated.' : 'Coupon created.');
    } else if (type === 'admin-order-status') {
      const order = state.orders.find(function (entry) { return entry.id === form.getAttribute('data-id'); });
      if (!order) return;
      const newStatus = value('status');
      const note = value('note');
      if (newStatus === 'CANCELLED' && order.status !== 'CANCELLED') {
        openConfirm('admin-status', order.id, 'Cancel order?', 'Cancel ' + order.trackingId + '? This will add a cancellation event to its timeline.');
        pendingConfirmation.newStatus = newStatus;
        pendingConfirmation.note = note;
        return;
      }
      if (newStatus === order.status && !note) { closeModal(); return; }
      order.status = newStatus;
      order.statusHistory.push({ status: newStatus, note: note || 'Status updated by admin', updatedBy: getUser()?.username || 'admin', timestamp: new Date().toISOString() });
      saveState(); closeModal(); renderRoute(true); toast('Order ' + order.trackingId + ' updated.');
    } else if (type === 'admin-notes') {
      const message = state.messages.find(function (entry) { return entry.id === form.getAttribute('data-id'); });
      if (message) { message.adminNotes = value('notes'); saveState(); toast('Internal notes saved.'); }
    }
  });

  document.addEventListener('change', function (event) {
    const target = event.target;
    if (target.matches('[data-image-upload]')) {
      const file = target.files && target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        const form = target.closest('form');
        const name = target.getAttribute('data-target');
        const input = form && form.querySelector('[name="' + name + '"]');
        const preview = form && form.querySelector('[data-image-preview="' + name + '"]');
        if (input) {
          if (input.matches('[data-image-gallery]')) {
            const existing = input.value.split(/[\n,]+/).map(function (image) { return image.trim(); }).filter(Boolean);
            const remaining = existing.slice(1).filter(function (image) { return image !== reader.result; });
            input.value = [reader.result].concat(remaining).join('\n');
          } else {
            input.value = reader.result;
          }
        }
        if (preview) preview.src = reader.result;
        toast('Image ready. Save the form to publish it.');
      };
      reader.readAsDataURL(file);
      return;
    }
    if (target.matches('[data-import-content]')) {
      const file = target.files && target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const backup = JSON.parse(reader.result);
          if (!backup || typeof backup !== 'object') throw new Error('Invalid backup');
          state.siteContent = { ...content(), ...(backup.siteContent || {}) };
          if (backup.settings && typeof backup.settings === 'object') {
            state.settings = normalizeSettings({ ...getStoreSettings(), ...backup.settings });
            state.currency = state.settings.currency;
          }
          if (Array.isArray(backup.categories)) state.categories = backup.categories;
          if (Array.isArray(backup.products)) state.products = backup.products.map(normalizeProduct);
          if (Array.isArray(backup.coupons)) state.coupons = backup.coupons;
          saveState(); renderRoute(true); toast('Content and settings backup imported.');
        } catch (error) { toast('That file is not a valid Ranisaiba content backup.', 'error'); }
        target.value = '';
      };
      reader.readAsText(file);
      return;
    }
    if (target.matches('[data-currency-select]')) {
      if (!CONFIG.currencies[target.value]) return;
      state.currency = target.value;
      state.settings = { ...getStoreSettings(), currency: state.currency };
      saveState(); renderRoute(true); toast('Prices and totals now shown in ' + state.currency + '.');
    } else if (target.matches('[data-store-sort]')) {
      const filters = { ...(state.storeFilters || {}) }; filters.sort = target.value; navigateStoreFilters(filters);
    } else if (target.matches('[data-filter]')) {
      const filters = { ...(state.storeFilters || {}) }; const key = target.getAttribute('data-filter');
      filters[key] = key === 'inStock' ? target.checked : target.value; navigateStoreFilters(filters);
    } else if (target.matches('[data-product-variant]')) {
      const product = getProduct(target.getAttribute('data-product-id'));
      const price = document.getElementById('detail-price');
      if (product && price) price.innerHTML = formatMoney(productPrice(product, target.value)) + (product.compareAtPrice ? '<span class="compare-price">' + formatMoney(product.compareAtPrice) + '</span>' : '');
      productQuantity = 1; const quantity = document.getElementById('product-quantity'); if (quantity) quantity.textContent = '1';
    } else if (target.matches('[data-admin-order-status]')) {
      const order = state.orders.find(function (entry) { return entry.id === target.getAttribute('data-id'); });
      const newStatus = target.value;
      if (!order) return;
      if (newStatus === 'CANCELLED' && order.status !== 'CANCELLED') {
        target.value = order.status;
        pendingConfirmation = { action: 'admin-status', id: order.id, newStatus: newStatus };
        openConfirm('admin-status', order.id, 'Cancel order?', 'Cancel ' + order.trackingId + '? This will add a cancellation event to its timeline.');
        pendingConfirmation.newStatus = newStatus;
      } else updateOrderStatus(order.id, newStatus, 'Status updated by admin');
    }
  });

  document.addEventListener('input', function (event) {
    if (event.target.id === 'global-search') renderSearchSuggestions(event.target.value);
    if (event.target.matches('[data-password-input]')) {
      const password = event.target.value;
      const score = Math.min(4, (password.length >= 8 ? 1 : 0) + (/[A-Z]/.test(password) ? 1 : 0) + (/\d/.test(password) ? 1 : 0) + (/[^A-Za-z0-9]/.test(password) ? 1 : 0));
      const bars = document.querySelectorAll('[data-password-strength] span');
      bars.forEach(function (bar, index) { bar.classList.toggle('filled', index < score); });
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') { closeCart(); closeModal(); document.getElementById('user-menu')?.classList.add('hidden'); document.getElementById('mobile-nav')?.classList.remove('open'); }
    if (event.key === 'Enter' && event.target.id === 'global-search') { event.preventDefault(); const query = event.target.value.trim(); navigate('/store' + (query ? '?q=' + encodeURIComponent(query) : '')); }
  });

  document.addEventListener('error', function (event) {
    if (event.target.tagName === 'IMG' && !event.target.dataset.fallback) { event.target.dataset.fallback = 'true'; event.target.src = 'assets/placeholder.svg'; }
  }, true);

  window.addEventListener('hashchange', function () { closeCart(); renderRoute(); });
  renderRoute();
  loadSharedContent();

})();
