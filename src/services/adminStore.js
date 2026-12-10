import {
  SEED_CATEGORIES,
  SEED_SUB_CATEGORIES,
  SEED_PRODUCTS,
  SEED_DELIVERY_ZONES,
  SEED_PICKUP_SETTINGS,
  SEED_ORDERS,
  SEED_INQUIRIES,
  SEED_CUSTOMERS,
} from '../data/seed';

const KEYS = {
  AUTH: 'jal_admin_auth',
  CATEGORIES: 'jal_admin_categories',
  SUB_CATEGORIES: 'jal_admin_sub_categories',
  PRODUCTS: 'jal_admin_products',
  DELIVERY: 'jal_admin_delivery',
  PICKUP: 'jal_admin_pickup',
  ORDERS: 'jal_admin_orders',
  INQUIRIES: 'jal_admin_inquiries',
  CUSTOMERS: 'jal_admin_customers',
};

function readOrSeed(key, seedData) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    localStorage.setItem(key, JSON.stringify(seedData));
    return seedData;
  } catch {
    return seedData;
  }
}

export const adminAuth = {
  getSession: () => {
    try {
      const raw = localStorage.getItem(KEYS.AUTH);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  login: (email, password) => {
    if (
      email.trim().toLowerCase() === 'admin@joyafricanaluxury.com' &&
      password === 'admin123'
    ) {
      const session = {
        email: email.trim().toLowerCase(),
        name: 'Store Administrator',
        loggedInAt: new Date().toISOString(),
      };
      localStorage.setItem(KEYS.AUTH, JSON.stringify(session));
      return { ok: true, session };
    }
    return { ok: false, message: 'Invalid email or password.' };
  },
  logout: () => {
    localStorage.removeItem(KEYS.AUTH);
  },
};

function saveKey(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event('jal-admin-store-updated'));
  } catch {
    // ignore storage quota errors
  }
}

export const adminStore = {
  getCategories: () => {
    const list = readOrSeed(KEYS.CATEGORIES, SEED_CATEGORIES);
    const needsBackfill = list.some((c) => !c.image);
    if (!needsBackfill) return list;
    const merged = list.map((c) => {
      if (c.image) return c;
      const seedMatch = SEED_CATEGORIES.find(
        (s) => s.id === c.id || s.slug === c.slug
      );
      return { ...c, image: seedMatch?.image || '' };
    });
    saveKey(KEYS.CATEGORIES, merged);
    return merged;
  },
  saveCategories: (list) => saveKey(KEYS.CATEGORIES, list),
  getSubCategories: () => readOrSeed(KEYS.SUB_CATEGORIES, SEED_SUB_CATEGORIES),
  saveSubCategories: (list) => saveKey(KEYS.SUB_CATEGORIES, list),
  getProducts: () => {
    const list = readOrSeed(KEYS.PRODUCTS, SEED_PRODUCTS);
    return list.map((p) => ({
      ...p,
      inStock: p.inStock !== undefined ? p.inStock : true,
      images: p.images && p.images.length > 0 ? p.images : p.image ? [p.image] : [],
    }));
  },
  saveProducts: (list) => saveKey(KEYS.PRODUCTS, list),
  getDeliveryZones: () => {
    const list = readOrSeed(KEYS.DELIVERY, SEED_DELIVERY_ZONES);
    return list.map((z) => ({
      ...z,
      estimatedTimeframe: z.estimatedTimeframe || 'Within 24 hours',
      isActive: z.isActive !== undefined ? z.isActive : true,
    }));
  },
  saveDeliveryZones: (list) => saveKey(KEYS.DELIVERY, list),
  getPickupSettings: () => readOrSeed(KEYS.PICKUP, SEED_PICKUP_SETTINGS),
  savePickupSettings: (settings) => saveKey(KEYS.PICKUP, settings),
  getOrders: () => {
    const list = readOrSeed(KEYS.ORDERS, SEED_ORDERS);
    return list.map((o) => {
      if (o.items && o.deliveryMethod) return o;
      const seedMatch = SEED_ORDERS.find((s) => s.id === o.id);
      return seedMatch ? { ...seedMatch, ...o, items: seedMatch.items, deliveryMethod: seedMatch.deliveryMethod } : o;
    });
  },
  saveOrders: (list) => saveKey(KEYS.ORDERS, list),
  getInquiries: () => readOrSeed(KEYS.INQUIRIES, SEED_INQUIRIES),
  saveInquiries: (list) => saveKey(KEYS.INQUIRIES, list),
  getCustomers: () => readOrSeed(KEYS.CUSTOMERS, SEED_CUSTOMERS),
};
