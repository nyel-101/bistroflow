const BASE_URL = "http://localhost:3000/api/v1";

// Toggle to `false` once your NestJS + TypeORM + MySQL backend is running
export const USE_MOCK_API = false;

const STORAGE_KEY = "fb_system_mock_db_v1";

const defaultSeedData = {
  users: [
    {
      userId: 1,
      fullName: "Admin Manager",
      email: "admin@bistroflow.ph",
      password: "password123",
      role: "Admin",
      isActive: true,
      createdAt: "2026-08-15T08:00:00Z",
    },
  ],
  categories: [
    {
      categoryId: 1,
      name: "Hot Beverages",
      description: "Coffee, espresso, and artisan teas",
      isActive: true,
    },
    {
      categoryId: 2,
      name: "Cold Beverages",
      description: "Iced coffee, fruit shakes, and sodas",
      isActive: true,
    },
    {
      categoryId: 3,
      name: "Main Course",
      description: "Rice meals, pasta, and grilled entrees",
      isActive: true,
    },
    {
      categoryId: 4,
      name: "Pastries & Desserts",
      description: "Cakes, croissants, and sweet bars",
      isActive: true,
    },
  ],
  menuItems: [
    {
      menuItemId: 1,
      categoryId: 1,
      name: "Caramel Macchiato",
      sku: "BEV-001",
      price: 145.0,
      stockQty: 40,
      isAvailable: true,
    },
    {
      menuItemId: 2,
      categoryId: 2,
      name: "Iced Matcha Latte",
      sku: "BEV-002",
      price: 155.0,
      stockQty: 32,
      isAvailable: true,
    },
    {
      menuItemId: 3,
      categoryId: 3,
      name: "Grilled Chicken Pesto",
      sku: "FOOD-001",
      price: 265.0,
      stockQty: 18,
      isAvailable: true,
    },
    {
      menuItemId: 4,
      categoryId: 4,
      name: "Mango Graham Bar",
      sku: "DES-001",
      price: 95.0,
      stockQty: 25,
      isAvailable: true,
    },
  ],
  orders: [
    {
      orderId: 1001,
      customerName: "Table 04 - Walk-in",
      status: "Preparing",
      totalAmount: 410.0,
      items: [
        {
          menuItemId: 1,
          name: "Caramel Macchiato",
          quantity: 1,
          unitPrice: 145.0,
        },
        {
          menuItemId: 3,
          name: "Grilled Chicken Pesto",
          quantity: 1,
          unitPrice: 265.0,
        },
      ],
      createdAt: "2026-08-15T09:30:00Z",
    },
  ],
  suppliers: [
    {
      supplierId: 1,
      companyName: "Visayas Coffee Roasters",
      contactPerson: "Marco Reyes",
      phone: "0917-555-0123",
      email: "orders@visayascoffee.ph",
    },
    {
      supplierId: 2,
      companyName: "Leyte Fresh Produce Co.",
      contactPerson: "Elena Cruz",
      phone: "0918-555-0456",
      email: "sales@leyteproduce.ph",
    },
  ],
};

function loadMockDb() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSeedData));
    return structuredClone(defaultSeedData);
  }
  return JSON.parse(raw);
}

function saveMockDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function standardError(statusCode, message, errors = []) {
  return {
    success: false,
    statusCode,
    message,
    errors: errors.length ? errors : [message],
    timestamp: new Date().toISOString(),
  };
}

function getToken() {
  return localStorage.getItem("fb_jwt_token");
}

async function liveRequest(method, endpoint, body = null) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

export const api = {
  auth: {
    async login({ email, password }) {
      if (!USE_MOCK_API)
        return liveRequest("POST", "/auth/login", { email, password });
      const db = loadMockDb();
      const user = db.users.find(
        (u) => u.email === email && u.password === password,
      );
      if (!user) throw standardError(401, "Invalid email or password.");
      const safeUser = {
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      };
      return {
        accessToken: `mock-jwt.${btoa(user.email)}.signature`,
        user: safeUser,
      };
    },
    async register({ fullName, email, password, role = "Staff" }) {
      if (!USE_MOCK_API)
        return liveRequest("POST", "/auth/register", {
          fullName,
          email,
          password,
          role,
        });
      const db = loadMockDb();
      if (db.users.some((u) => u.email === email))
        throw standardError(409, "Email is already registered.");
      const newUser = {
        userId: Date.now(),
        fullName,
        email,
        password,
        role,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      db.users.push(newUser);
      saveMockDb(db);
      return { userId: newUser.userId, fullName, email, role };
    },
    async me() {
      if (!USE_MOCK_API) return liveRequest("GET", "/auth/me");
      if (!getToken())
        throw standardError(401, "Unauthorized. Missing JWT token.");
      return JSON.parse(localStorage.getItem("fb_user") || "null");
    },
  },
  categories: {
    async getAll() {
      if (!USE_MOCK_API) return liveRequest("GET", "/categories");
      return loadMockDb().categories;
    },
    async getById(id) {
      if (!USE_MOCK_API) return liveRequest("GET", `/categories/${id}`);
      const item = loadMockDb().categories.find(
        (c) => c.categoryId === Number(id),
      );
      if (!item) throw standardError(404, `Category ${id} not found.`);
      return item;
    },
    async getMenuItems(id) {
      if (!USE_MOCK_API)
        return liveRequest("GET", `/categories/${id}/menu-items`);
      return loadMockDb().menuItems.filter((m) => m.categoryId === Number(id));
    },
    async create(payload) {
      if (!USE_MOCK_API) return liveRequest("POST", "/categories", payload);
      const db = loadMockDb();
      if (!payload.name?.trim())
        throw standardError(400, "Category name is required.");
      const created = {
        categoryId: db.categories.length
          ? Math.max(...db.categories.map((c) => c.categoryId)) + 1
          : 1,
        name: payload.name.trim(),
        description: payload.description || "",
        isActive: true,
      };
      db.categories.push(created);
      saveMockDb(db);
      return created;
    },
    async update(id, payload) {
      if (!USE_MOCK_API)
        return liveRequest("PATCH", `/categories/${id}`, payload);
      const db = loadMockDb();
      const idx = db.categories.findIndex((c) => c.categoryId === Number(id));
      if (idx === -1) throw standardError(404, `Category ${id} not found.`);
      db.categories[idx] = { ...db.categories[idx], ...payload };
      saveMockDb(db);
      return db.categories[idx];
    },
    async remove(id) {
      if (!USE_MOCK_API) return liveRequest("DELETE", `/categories/${id}`);
      const db = loadMockDb();
      db.categories = db.categories.filter((c) => c.categoryId !== Number(id));
      saveMockDb(db);
      return null;
    },
  },
  menuItems: {
    async getAll(params = {}) {
      const qs = new URLSearchParams(
        Object.entries(params).filter(
          ([, v]) => v !== "" && v !== undefined && v !== null,
        ),
      ).toString();
      if (!USE_MOCK_API)
        return liveRequest("GET", `/menu-items${qs ? `?${qs}` : ""}`);
      let items = loadMockDb().menuItems;
      if (params.categoryId)
        items = items.filter((i) => i.categoryId === Number(params.categoryId));
      if (params.search) {
        const q = params.search.toLowerCase();
        items = items.filter(
          (i) =>
            i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q),
        );
      }
      if (params.isAvailable !== undefined && params.isAvailable !== "") {
        items = items.filter(
          (i) => String(i.isAvailable) === String(params.isAvailable),
        );
      }
      return items;
    },
    async getById(id) {
      if (!USE_MOCK_API) return liveRequest("GET", `/menu-items/${id}`);
      const item = loadMockDb().menuItems.find(
        (i) => i.menuItemId === Number(id),
      );
      if (!item) throw standardError(404, `Menu item ${id} not found.`);
      return item;
    },
    async create(payload) {
      if (!USE_MOCK_API) return liveRequest("POST", "/menu-items", payload);
      const db = loadMockDb();
      if (!payload.name || !payload.sku || Number(payload.price) <= 0) {
        throw standardError(
          400,
          "Valid name, SKU, and positive price are required.",
        );
      }
      if (
        db.menuItems.some(
          (m) => m.sku.toLowerCase() === payload.sku.toLowerCase(),
        )
      ) {
        throw standardError(409, `SKU "${payload.sku}" already exists.`);
      }
      const created = {
        menuItemId: db.menuItems.length
          ? Math.max(...db.menuItems.map((m) => m.menuItemId)) + 1
          : 1,
        categoryId: Number(payload.categoryId),
        name: payload.name.trim(),
        sku: payload.sku.trim().toUpperCase(),
        price: Number(payload.price),
        stockQty: Number(payload.stockQty ?? 0),
        isAvailable: Boolean(payload.isAvailable ?? true),
      };
      db.menuItems.push(created);
      saveMockDb(db);
      return created;
    },
    async replace(id, payload) {
      if (!USE_MOCK_API)
        return liveRequest("PUT", `/menu-items/${id}`, payload);
      const db = loadMockDb();
      const idx = db.menuItems.findIndex((m) => m.menuItemId === Number(id));
      if (idx === -1) throw standardError(404, `Menu item ${id} not found.`);
      db.menuItems[idx] = {
        menuItemId: Number(id),
        categoryId: Number(payload.categoryId),
        name: payload.name,
        sku: payload.sku,
        price: Number(payload.price),
        stockQty: Number(payload.stockQty),
        isAvailable: Boolean(payload.isAvailable),
      };
      saveMockDb(db);
      return db.menuItems[idx];
    },
    async update(id, payload) {
      if (!USE_MOCK_API)
        return liveRequest("PATCH", `/menu-items/${id}`, payload);
      const db = loadMockDb();
      const idx = db.menuItems.findIndex((m) => m.menuItemId === Number(id));
      if (idx === -1) throw standardError(404, `Menu item ${id} not found.`);
      db.menuItems[idx] = { ...db.menuItems[idx], ...payload };
      saveMockDb(db);
      return db.menuItems[idx];
    },
    async remove(id) {
      if (!USE_MOCK_API) return liveRequest("DELETE", `/menu-items/${id}`);
      const db = loadMockDb();
      db.menuItems = db.menuItems.filter((m) => m.menuItemId !== Number(id));
      saveMockDb(db);
      return null;
    },
  },
  orders: {
    async getAll(params = {}) {
      const qs = params.status
        ? `?status=${encodeURIComponent(params.status)}`
        : "";
      if (!USE_MOCK_API) return liveRequest("GET", `/orders${qs}`);
      let orders = loadMockDb().orders;
      if (params.status)
        orders = orders.filter((o) => o.status === params.status);
      return orders;
    },
    async getById(id) {
      if (!USE_MOCK_API) return liveRequest("GET", `/orders/${id}`);
      const order = loadMockDb().orders.find((o) => o.orderId === Number(id));
      if (!order) throw standardError(404, `Order ${id} not found.`);
      return order;
    },
    async create(payload) {
      if (!USE_MOCK_API) return liveRequest("POST", "/orders", payload);
      const db = loadMockDb();
      if (!payload.customerName?.trim() || !payload.items?.length) {
        throw standardError(
          400,
          "Customer/table name and at least one menu item are required.",
        );
      }
      const totalAmount = payload.items.reduce(
        (sum, i) => sum + i.unitPrice * i.quantity,
        0,
      );
      const created = {
        orderId: db.orders.length
          ? Math.max(...db.orders.map((o) => o.orderId)) + 1
          : 1001,
        customerName: payload.customerName.trim(),
        status: "Pending",
        totalAmount,
        items: payload.items,
        createdAt: new Date().toISOString(),
      };
      payload.items.forEach((line) => {
        const menuItem = db.menuItems.find(
          (m) => m.menuItemId === line.menuItemId,
        );
        if (menuItem)
          menuItem.stockQty = Math.max(0, menuItem.stockQty - line.quantity);
      });
      db.orders.unshift(created);
      saveMockDb(db);
      return created;
    },
    async updateStatus(id, status) {
      if (!USE_MOCK_API)
        return liveRequest("PATCH", `/orders/${id}/status`, { status });
      const db = loadMockDb();
      const idx = db.orders.findIndex((o) => o.orderId === Number(id));
      if (idx === -1) throw standardError(404, `Order ${id} not found.`);
      db.orders[idx].status = status;
      saveMockDb(db);
      return db.orders[idx];
    },
    async remove(id) {
      if (!USE_MOCK_API) return liveRequest("DELETE", `/orders/${id}`);
      const db = loadMockDb();
      db.orders = db.orders.filter((o) => o.orderId !== Number(id));
      saveMockDb(db);
      return null;
    },
  },
  suppliers: {
    async getAll() {
      if (!USE_MOCK_API) return liveRequest("GET", "/suppliers");
      return loadMockDb().suppliers;
    },
    async create(payload) {
      if (!USE_MOCK_API) return liveRequest("POST", "/suppliers", payload);
      const db = loadMockDb();
      if (!payload.companyName?.trim())
        throw standardError(400, "Company name is required.");
      const created = {
        supplierId: db.suppliers.length
          ? Math.max(...db.suppliers.map((s) => s.supplierId)) + 1
          : 1,
        companyName: payload.companyName.trim(),
        contactPerson: payload.contactPerson || "",
        phone: payload.phone || "",
        email: payload.email || "",
      };
      db.suppliers.push(created);
      saveMockDb(db);
      return created;
    },
    async update(id, payload) {
      if (!USE_MOCK_API)
        return liveRequest("PATCH", `/suppliers/${id}`, payload);
      const db = loadMockDb();
      const idx = db.suppliers.findIndex((s) => s.supplierId === Number(id));
      if (idx === -1) throw standardError(404, `Supplier ${id} not found.`);
      db.suppliers[idx] = { ...db.suppliers[idx], ...payload };
      saveMockDb(db);
      return db.suppliers[idx];
    },
    async remove(id) {
      if (!USE_MOCK_API) return liveRequest("DELETE", `/suppliers/${id}`);
      const db = loadMockDb();
      db.suppliers = db.suppliers.filter((s) => s.supplierId !== Number(id));
      saveMockDb(db);
      return null;
    },
  },
};
