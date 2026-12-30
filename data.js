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
    heroImage: "assets/store/teal-anarkali-set.jpg",
    aboutTitle: "Our story",
    aboutText: "We bring together comfortable clothing, useful layers and everyday pieces chosen with care. Our goal is simple: make getting dressed feel effortless.",
    aboutImage: "assets/store/rose-anarkali-set.jpg",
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
    {
      id: "cat-kurti",
      name: "Kurti Sets",
      slug: "kurti-sets",
      image: "assets/store/maroon-peacock-kurti-set.jpg",
      description: "Embroidered kurtis with matching trousers."
    },
    {
      id: "cat-anarkali",
      name: "Anarkali Sets",
      slug: "anarkali-sets",
      image: "assets/store/teal-anarkali-set.jpg",
      description: "Flowing anarkalis for everyday and festive wear."
    },
    {
      id: "cat-festive",
      name: "Festive Wear",
      slug: "festive-wear",
      image: "assets/store/burgundy-anarkali-set.jpg",
      description: "Rich colours and ornate details for special occasions."
    },
    {
      id: "cat-everyday",
      name: "Everyday Wear",
      slug: "everyday-wear",
      image: "assets/store/purple-floral-kurti-set.jpg",
      description: "Comfortable sets for relaxed everyday styling."
    }
  ];

  const CLOTHING_PRODUCTS = [
    {
      id: "cl-001",
      name: "Teal Anarkali Set",
      slug: "teal-anarkali-set",
      sku: "RS-CL-001",
      category: "Anarkali Sets",
      price: 4800,
      compareAtPrice: null,
      stock: 8,
      images: ["assets/store/teal-anarkali-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A flowing teal anarkali with delicate gold detailing.",
      description: "A flowing teal anarkali with intricate gold detailing and a coordinating dupatta. An elegant choice for celebrations and special outings.",
      isFeatured: true,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Anarkali and dupatta"
      }
    },
    {
      id: "cl-002",
      name: "Rose Anarkali Set",
      slug: "rose-anarkali-set",
      sku: "RS-CL-002",
      category: "Anarkali Sets",
      price: 4500,
      compareAtPrice: null,
      stock: 6,
      images: ["assets/store/rose-anarkali-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A soft rose anarkali with shimmering embroidery.",
      description: "A soft rose anarkali with shimmering embroidery and a lightweight dupatta. A graceful option for festive gatherings.",
      isFeatured: false,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Anarkali and dupatta"
      }
    },
    {
      id: "cl-003",
      name: "Mint Anarkali Set",
      slug: "mint-anarkali-set",
      sku: "RS-CL-003",
      category: "Anarkali Sets",
      price: 4600,
      compareAtPrice: null,
      stock: 7,
      images: ["assets/store/mint-anarkali-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A mint-green anarkali with delicate gold motifs.",
      description: "A mint-green anarkali with delicate gold motifs and an elegant silhouette. Light, colorful, and easy to dress up.",
      isFeatured: false,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Anarkali and dupatta"
      }
    },
    {
      id: "cl-004",
      name: "Burgundy Anarkali Set",
      slug: "burgundy-anarkali-set",
      sku: "RS-CL-004",
      category: "Festive Wear",
      price: 4900,
      compareAtPrice: null,
      stock: 5,
      images: ["assets/store/burgundy-anarkali-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A deep burgundy anarkali with ornate gold embellishment.",
      description: "A deep burgundy anarkali with ornate gold embellishment and a coordinating dupatta, made for festive occasions.",
      isFeatured: true,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Anarkali and dupatta"
      }
    },
    {
      id: "cl-005",
      name: "Emerald Anarkali Set",
      slug: "emerald-anarkali-set",
      sku: "RS-CL-005",
      category: "Anarkali Sets",
      price: 4700,
      compareAtPrice: null,
      stock: 9,
      images: ["assets/store/emerald-anarkali-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "An emerald-green anarkali with refined gold detailing.",
      description: "An emerald-green anarkali with refined gold detailing and a graceful drape. A rich colour for weddings and festive wear.",
      isFeatured: false,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Anarkali and dupatta"
      }
    },
    {
      id: "cl-006",
      name: "Maroon Peacock Kurti Set",
      slug: "maroon-peacock-kurti-set",
      sku: "RS-CL-006",
      category: "Kurti Sets",
      price: 4200,
      compareAtPrice: null,
      stock: 4,
      images: ["assets/store/maroon-peacock-kurti-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A maroon kurti with peacock motifs and matching trousers.",
      description: "A maroon kurti featuring detailed peacock motifs, paired with coordinating trousers for a complete coordinated look.",
      isFeatured: false,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Kurti and trousers"
      }
    },
    {
      id: "cl-007",
      name: "Black Peacock Kurti Set",
      slug: "black-peacock-kurti-set",
      sku: "RS-CL-007",
      category: "Kurti Sets",
      price: 4000,
      compareAtPrice: null,
      stock: 10,
      images: ["assets/store/black-peacock-kurti-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A black kurti set with detailed peacock embroidery.",
      description: "A black kurti set featuring detailed peacock embroidery and matching trousers. A versatile statement piece for everyday and special wear.",
      isFeatured: true,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Kurti and trousers"
      }
    },
    {
      id: "cl-008",
      name: "Teal Peacock Kurti Set",
      slug: "teal-peacock-kurti-set",
      sku: "RS-CL-008",
      category: "Kurti Sets",
      price: 4300,
      compareAtPrice: null,
      stock: 6,
      images: ["assets/store/teal-peacock-kurti-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A teal kurti set with peacock artwork and matching trousers.",
      description: "A teal kurti set with peacock artwork and a coordinating trouser. Bright, detailed, and ready for festive styling.",
      isFeatured: false,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Kurti and trousers"
      }
    },
    {
      id: "cl-009",
      name: "Red Floral Kurti Set",
      slug: "red-floral-kurti-set",
      sku: "RS-CL-009",
      category: "Kurti Sets",
      price: 4100,
      compareAtPrice: null,
      stock: 8,
      images: ["assets/store/red-floral-kurti-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A red kurti set with colorful floral embroidery.",
      description: "A red kurti set with colorful floral embroidery and matching trousers. A vibrant choice for celebrations and everyday wear.",
      isFeatured: true,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Kurti and trousers"
      }
    },
    {
      id: "cl-010",
      name: "Purple Floral Kurti Set",
      slug: "purple-floral-kurti-set",
      sku: "RS-CL-010",
      category: "Everyday Wear",
      price: 4400,
      compareAtPrice: null,
      stock: 5,
      images: ["assets/store/purple-floral-kurti-set.jpg"],
      variants: ["S", "M", "L", "XL"],
      variantAdjustments: {},
      shortDescription: "A purple kurti set with vibrant floral embroidery.",
      description: "A purple kurti set with vibrant floral neckline and hem embroidery, paired with matching trousers for an easy coordinated outfit.",
      isFeatured: false,
      isActive: true,
      createdAt: "2026-12-30",
      specifications: {
        "Set Includes": "Kurti and trousers"
      }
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
    passwordHash: "e86f78a8a3caf0b60d8e74e5942aa6d86dc150cd3c03338aef25b7d2d7e3acc7",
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
