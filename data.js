/* Store configuration and editable initial content for Ranisaiba.
 * The clothing catalog is editable demo data. One preprovisioned administrator is created;
 * public registrations are customers, and orders, messages, coupons, and reviews start empty.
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
    tagline: "Considered clothing for everyday living",
    announcement: "New clothing collection · Thoughtfully chosen for every day",
    heroEyebrow: "Welcome to Ranisaiba",
    heroTitle: "Good things, made for living.",
    heroText: "Discover our latest collection of comfortable, thoughtfully chosen clothing for every day.",
    heroImage: "assets/original-clothing-04.jpg",
    aboutTitle: "Our story",
    aboutText: "We bring together comfortable clothing, useful layers and everyday pieces chosen with care. Our goal is simple: make getting dressed feel effortless.",
    aboutImage: "assets/original-clothing-06.jpg",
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

  const CLOTHING_CATEGORIES = [
    { id: "cat-women", name: "Women", slug: "women", image: "assets/original-clothing-04.jpg", description: "Easy silhouettes for every day." },
    { id: "cat-men", name: "Men", slug: "men", image: "assets/original-clothing-01.jpg", description: "Comfortable staples and layers." },
    { id: "cat-kids", name: "Kids", slug: "kids", image: "assets/original-clothing-07.jpg", description: "Soft, playful pieces for little ones." },
    { id: "cat-unisex", name: "Unisex", slug: "unisex", image: "assets/original-clothing-09.jpg", description: "Versatile layers for everyone." }
  ];

  const CLOTHING_PRODUCTS = [
    {
      id: "cl-001", name: "Everyday Linen Shirt", slug: "everyday-linen-shirt", sku: "RS-CL-001", category: "Men",
      price: 1890, compareAtPrice: 2190, stock: 12,
      images: ["assets/original-clothing-01.jpg"], variants: ["S", "M", "L", "XL"], variantAdjustments: { XL: 100 },
      shortDescription: "A breathable casual shirt with a relaxed, easy fit.",
      description: "A versatile linen-blend shirt for warm days and casual plans. Cut with a comfortable relaxed fit and finished with a soft collar that works with trousers, shorts, or denim.",
      isFeatured: true, isActive: true, createdAt: "2026-11-08",
      specifications: { Material: "Linen blend", Fit: "Relaxed", Sizes: "S–XL", Care: "Gentle machine wash" }
    },
    {
      id: "cl-002", name: "Classic Denim Jacket", slug: "classic-denim-jacket", sku: "RS-CL-002", category: "Men",
      price: 3200, compareAtPrice: null, stock: 5,
      images: ["assets/original-clothing-02.jpg"], variants: ["S", "M", "L", "XL"], variantAdjustments: { XL: 150 },
      shortDescription: "A timeless denim layer with a clean, classic shape.",
      description: "A wardrobe-defining denim jacket with a comfortable fit and durable finish. Wear it over a tee, shirt, or light knit for an effortless everyday layer.",
      isFeatured: true, isActive: true, createdAt: "2026-10-18",
      specifications: { Material: "Cotton denim", Fit: "Classic", Sizes: "S–XL", Care: "Wash inside out" }
    },
    {
      id: "cl-003", name: "Relaxed Cotton Trousers", slug: "relaxed-cotton-trousers", sku: "RS-CL-003", category: "Men",
      price: 1650, compareAtPrice: null, stock: 0,
      images: ["assets/original-clothing-03.jpg"], variants: ["30", "32", "34", "36"], variantAdjustments: {},
      shortDescription: "Easy everyday trousers with room to move.",
      description: "Soft cotton trousers with a relaxed straight leg and a comfortable waistband. An easy alternative to formal tailoring for workdays and weekends.",
      isFeatured: false, isActive: true, createdAt: "2026-09-22",
      specifications: { Material: "Cotton twill", Fit: "Relaxed straight", Sizes: "30–36", Care: "Machine wash cold" }
    },
    {
      id: "cl-004", name: "Floral Summer Dress", slug: "floral-summer-dress", sku: "RS-CL-004", category: "Women",
      price: 2400, compareAtPrice: 2800, stock: 8,
      images: ["assets/original-clothing-04.jpg"], variants: ["XS", "S", "M", "L"], variantAdjustments: {},
      shortDescription: "A light floral dress made for sunny days.",
      description: "An airy floral dress with an easy silhouette and a comfortable feel. Dress it up with sandals or keep it casual with your favourite sneakers.",
      isFeatured: true, isActive: true, createdAt: "2026-11-20",
      specifications: { Material: "Lightweight cotton", Fit: "Easy fit", Sizes: "XS–L", Care: "Gentle machine wash" }
    },
    {
      id: "cl-005", name: "Blue Midi Dress", slug: "blue-midi-dress", sku: "RS-CL-005", category: "Women",
      price: 2800, compareAtPrice: null, stock: 3,
      images: ["assets/original-clothing-05.jpg"], variants: ["XS", "S", "M", "L"], variantAdjustments: { L: 100 },
      shortDescription: "A polished midi silhouette for dinners and gatherings.",
      description: "A flowing blue midi dress with a flattering shape and an easy drape. A versatile piece for evening events, celebrations, or a special weekend outing.",
      isFeatured: true, isActive: true, createdAt: "2026-10-04",
      specifications: { Material: "Viscose blend", Length: "Midi", Sizes: "XS–L", Care: "Delicate cycle" }
    },
    {
      id: "cl-006", name: "Knitted Cardigan", slug: "knitted-cardigan", sku: "RS-CL-006", category: "Women",
      price: 2100, compareAtPrice: null, stock: 10,
      images: ["assets/original-clothing-06.jpg"], variants: ["S", "M", "L", "XL"], variantAdjustments: { XL: 100 },
      shortDescription: "A soft knit layer for cool mornings and slow evenings.",
      description: "A cosy knitted cardigan with a relaxed fit and soft buttons. Wear it open over a dress or buttoned up with trousers for an easy layered look.",
      isFeatured: false, isActive: true, createdAt: "2026-08-16",
      specifications: { Material: "Soft knit blend", Fit: "Relaxed", Sizes: "S–XL", Care: "Hand wash cold" }
    },
    {
      id: "cl-007", name: "Kids Mustard Tee", slug: "kids-mustard-tee", sku: "RS-CL-007", category: "Kids",
      price: 750, compareAtPrice: null, stock: 20,
      images: ["assets/original-clothing-07.jpg"], variants: ["2Y", "4Y", "6Y", "8Y"], variantAdjustments: {},
      shortDescription: "A soft cotton tee in a cheerful everyday colour.",
      description: "A comfortable cotton tee for playdays and school days. The soft fabric and easy fit make it simple to layer or wear on its own.",
      isFeatured: true, isActive: true, createdAt: "2026-11-02",
      specifications: { Material: "Organic cotton", Fit: "Regular", Sizes: "2Y–8Y", Care: "Machine wash gentle" }
    },
    {
      id: "cl-008", name: "Kids Cotton Henley", slug: "kids-cotton-henley", sku: "RS-CL-008", category: "Kids",
      price: 850, compareAtPrice: null, stock: 6,
      images: ["assets/original-clothing-08.jpg"], variants: ["2Y", "4Y", "6Y", "8Y"], variantAdjustments: {},
      shortDescription: "A cosy henley with an easy, playful feel.",
      description: "A soft long-sleeve henley for cooler days. Its simple buttons and comfortable cut make it an easy addition to a child's everyday wardrobe.",
      isFeatured: false, isActive: true, createdAt: "2026-09-14",
      specifications: { Material: "Cotton jersey", Fit: "Regular", Sizes: "2Y–8Y", Care: "Machine wash cold" }
    },
    {
      id: "cl-009", name: "Everyday Cotton Hoodie", slug: "everyday-cotton-hoodie", sku: "RS-CL-009", category: "Unisex",
      price: 1950, compareAtPrice: null, stock: 7,
      images: ["assets/original-clothing-09.jpg"], variants: ["S", "M", "L", "XL", "XXL"], variantAdjustments: { XXL: 150 },
      shortDescription: "A cosy cotton hoodie for relaxed days and cool nights.",
      description: "A soft, roomy hoodie made for everyday comfort. The cotton blend feels gentle against the skin and works equally well for lounging or casual outings.",
      isFeatured: true, isActive: true, createdAt: "2026-10-28",
      specifications: { Material: "Cotton blend", Fit: "Relaxed", Sizes: "S–XXL", Care: "Machine wash cold" }
    },
    {
      id: "cl-010", name: "Woven Linen Scarf", slug: "woven-linen-scarf", sku: "RS-CL-010", category: "Unisex",
      price: 850, compareAtPrice: null, stock: 4,
      images: ["assets/original-clothing-10.jpg"], variants: ["Oat", "Sage"], variantAdjustments: {},
      shortDescription: "A lightweight woven layer in a calm neutral tone.",
      description: "A lightweight woven scarf that adds an easy finishing touch to any outfit. Wear it around your neck, on a bag, or as a simple accessory at home.",
      isFeatured: false, isActive: true, createdAt: "2026-07-30",
      specifications: { Material: "Linen silk blend", Dimensions: "180 × 35 cm", Sizes: "Oat / Sage", Care: "Gentle hand wash" }
    }
  ];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  /* A single local administrator. The temporary plaintext password is kept in
   * the ignored .admin-credentials file; only its hash is stored here.
   * Public registration never uses this role. */
  const PROVISIONED_ADMIN = {
    id: "u-admin",
    username: "admin",
    email: "admin@ranisaiba.local",
    fullName: "Store Administrator",
    phone: "",
    role: "ADMIN",
    isSuspended: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    password: "",
    passwordHash: "04fdfe5ecdcf22613156e31338cd2fe55abdb867589a88eb1a658d8e53d3024c",
    requiresPasswordSetup: false
  };

  function createProvisionedAdmin() {
    return clone(PROVISIONED_ADMIN);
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
      version: 4,
      products: clone(CLOTHING_PRODUCTS),
      categories: clone(CLOTHING_CATEGORIES),
      users: [createProvisionedAdmin()],
      coupons: [],
      messages: [],
      reviews: [],
      orders: [],
      cart: [],
      wishlist: [],
      cartCoupon: "",
      contactTimes: [],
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
    CLOTHING_CATEGORIES: CLOTHING_CATEGORIES,
    CLOTHING_PRODUCTS: CLOTHING_PRODUCTS,
    createProvisionedAdmin: createProvisionedAdmin,
    clone: clone,
    roundMoney: roundMoney,
    calculateTotals: calculateTotals,
    createInitialState: createInitialState
  };
})();
