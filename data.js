/* Store configuration and editable initial content for Ranisaiba.
 * There are intentionally no sample products, orders, messages, coupons, or users.
 * All monetary values are stored in STORE_CONFIG.baseCurrency.
 */
(function () {
  "use strict";

  const STORE_CONFIG = {
    baseCurrency: "NPR",
    taxRate: 0.13,
    shippingFee: 150,
    freeShippingThreshold: 5000,
    currencies: {
      NPR: { rate: 1, locale: "en-IN", label: "Nepalese Rupee" },
      USD: { rate: 1 / 133, locale: "en-US", label: "US Dollar" },
      EUR: { rate: 1 / 144, locale: "de-DE", label: "Euro" },
      INR: { rate: 1 / 1.58, locale: "en-IN", label: "Indian Rupee" }
    }
  };

  /* These are editable brand defaults, not sample catalog or transaction data. */
  const DEFAULT_CONTENT = {
    brandName: "Ranisaiba",
    tagline: "Considered goods for everyday living",
    announcement: "Thoughtful goods for everyday living",
    heroEyebrow: "Welcome to Ranisaiba",
    heroTitle: "Good things, made for living.",
    heroText: "Your story starts here. Sign in to the admin panel to add your products, text and images.",
    heroImage: "assets/placeholder.svg",
    aboutTitle: "Our story",
    aboutText: "Share your brand story, mission and values here. You can edit this text from the admin panel.",
    aboutImage: "assets/placeholder.svg",
    newsletterTitle: "Stay in the know",
    newsletterText: "Sign up for updates from our team.",
    contactEmail: "",
    contactPhone: "",
    contactAddress: "",
    businessHours: "",
    contactTitle: "We’d love to hear from you.",
    contactText: "Questions about a product, an order or something else? Send us a note and our team will get back to you.",
    contactSidebarTitle: "Come say hello",
    contactSidebarText: "We’re a small team with a soft spot for good conversations."
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  /* Shared by the storefront and new orders. Amounts stay in base currency. */
  function calculateTotals(items, coupons, couponCode) {
    const subtotal = roundMoney((items || []).reduce(function (sum, item) {
      return sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0);
    }, 0));
    const code = String(couponCode || (items && items.couponCode) || "").toUpperCase();
    const coupon = (coupons || []).find(function (entry) { return entry.code === code && entry.isActive; });
    let discount = 0;
    if (coupon && subtotal >= Number(coupon.minOrderAmount || 0)) {
      discount = coupon.discountType === "PERCENTAGE"
        ? subtotal * Number(coupon.discountValue) / 100
        : Number(coupon.discountValue);
      discount = Math.min(roundMoney(discount), subtotal);
    }
    const shippingFee = subtotal === 0 || subtotal - discount >= STORE_CONFIG.freeShippingThreshold
      ? 0
      : STORE_CONFIG.shippingFee;
    const tax = roundMoney((subtotal - discount) * STORE_CONFIG.taxRate);
    return {
      subtotal: subtotal,
      discount: discount,
      shippingFee: shippingFee,
      tax: tax,
      total: roundMoney(subtotal - discount + shippingFee + tax)
    };
  }

  function createInitialState() {
    return {
      version: 3,
      products: [],
      categories: [],
      users: [],
      coupons: [],
      messages: [],
      reviews: [],
      orders: [],
      cart: [],
      wishlist: [],
      cartCoupon: "",
      newsletter: [],
      user: null,
      accountTab: "profile",
      selectedMessageId: "",
      storeLimit: 8,
      siteContent: clone(DEFAULT_CONTENT)
    };
  }

  window.RanisaibaData = {
    STORE_CONFIG: STORE_CONFIG,
    DEFAULT_CONTENT: DEFAULT_CONTENT,
    clone: clone,
    roundMoney: roundMoney,
    calculateTotals: calculateTotals,
    createInitialState: createInitialState
  };
})();
