const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Seed Data matching api.js schema
let users = [
  {
    userId: 1,
    fullName: 'Admin Manager',
    email: 'admin@bistroflow.ph',
    password: 'password123',
    role: 'Admin',
    isActive: true,
    createdAt: '2026-08-15T08:00:00Z',
  },
];

let categories = [
  { categoryId: 1, name: 'Hot Beverages', description: 'Coffee, espresso, and artisan teas', isActive: true },
  { categoryId: 2, name: 'Cold Beverages', description: 'Iced coffee, fruit shakes, and sodas', isActive: true },
  { categoryId: 3, name: 'Main Course', description: 'Rice meals, pasta, and grilled entrees', isActive: true },
  { categoryId: 4, name: 'Pastries & Desserts', description: 'Cakes, croissants, and sweet bars', isActive: true },
];

let menuItems = [
  { menuItemId: 1, categoryId: 1, name: 'Caramel Macchiato', sku: 'BEV-001', price: 145.0, stockQty: 40, isAvailable: true },
  { menuItemId: 2, categoryId: 2, name: 'Iced Matcha Latte', sku: 'BEV-002', price: 155.0, stockQty: 32, isAvailable: true },
  { menuItemId: 3, categoryId: 3, name: 'Grilled Chicken Pesto', sku: 'FOOD-001', price: 265.0, stockQty: 18, isAvailable: true },
  { menuItemId: 4, categoryId: 4, name: 'Mango Graham Bar', sku: 'DES-001', price: 95.0, stockQty: 25, isAvailable: true },
];

let orders = [
  {
    orderId: 1001,
    customerName: 'Table 04 - Walk-in',
    status: 'Preparing',
    totalAmount: 410.0,
    items: [
      { menuItemId: 1, name: 'Caramel Macchiato', quantity: 1, unitPrice: 145.0 },
      { menuItemId: 3, name: 'Grilled Chicken Pesto', quantity: 1, unitPrice: 265.0 },
    ],
    createdAt: '2026-08-15T09:30:00Z',
  },
];

let suppliers = [
  { supplierId: 1, companyName: 'Visayas Coffee Roasters', contactPerson: 'Marco Reyes', phone: '0917-555-0123', email: 'orders@visayascoffee.ph' },
  { supplierId: 2, companyName: 'Leyte Fresh Produce Co.', contactPerson: 'Elena Cruz', phone: '0918-555-0456', email: 'sales@leyteproduce.ph' },
];

const sendError = (res, statusCode, message) =>
  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: [message],
    timestamp: new Date().toISOString(),
  });

// --- AUTH ---
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) return sendError(res, 401, 'Invalid email or password.');
  const safeUser = { userId: user.userId, fullName: user.fullName, email: user.email, role: user.role };
  const token = `live-jwt.${Buffer.from(user.email).toString('base64')}.sig`;
  res.json({ accessToken: token, user: safeUser });
});

app.post('/api/v1/auth/register', (req, res) => {
  const { fullName, email, password, role = 'Staff' } = req.body;
  if (!fullName || !email || !password) return sendError(res, 400, 'All fields are required.');
  if (users.some((u) => u.email === email)) return sendError(res, 409, 'Email is already registered.');
  const newUser = { userId: Date.now(), fullName, email, password, role, isActive: true, createdAt: new Date().toISOString() };
  users.push(newUser);
  res.status(201).json({ userId: newUser.userId, fullName, email, role });
});

app.get('/api/v1/auth/me', (req, res) => {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return sendError(res, 401, 'Unauthorized. Missing JWT token.');
  const user = users[0];
  res.json({ userId: user.userId, fullName: user.fullName, email: user.email, role: user.role });
});

// --- CATEGORIES ---
app.get('/api/v1/categories', (req, res) => res.json(categories));

app.get('/api/v1/categories/:id', (req, res) => {
  const item = categories.find((c) => c.categoryId === Number(req.params.id));
  if (!item) return sendError(res, 404, `Category ${req.params.id} not found.`);
  res.json(item);
});

app.get('/api/v1/categories/:id/menu-items', (req, res) => {
  res.json(menuItems.filter((m) => m.categoryId === Number(req.params.id)));
});

app.post('/api/v1/categories', (req, res) => {
  const { name, description } = req.body;
  if (!name?.trim()) return sendError(res, 400, 'Category name is required.');
  const created = {
    categoryId: categories.length ? Math.max(...categories.map((c) => c.categoryId)) + 1 : 1,
    name: name.trim(),
    description: description || '',
    isActive: true,
  };
  categories.push(created);
  res.status(201).json(created);
});

app.patch('/api/v1/categories/:id', (req, res) => {
  const idx = categories.findIndex((c) => c.categoryId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Category ${req.params.id} not found.`);
  categories[idx] = { ...categories[idx], ...req.body };
  res.json(categories[idx]);
});

app.delete('/api/v1/categories/:id', (req, res) => {
  const idx = categories.findIndex((c) => c.categoryId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Category ${req.params.id} not found.`);
  categories.splice(idx, 1);
  res.status(204).send();
});

// --- MENU ITEMS ---
app.get('/api/v1/menu-items', (req, res) => {
  let items = [...menuItems];
  const { categoryId, search, isAvailable } = req.query;
  if (categoryId) items = items.filter((i) => i.categoryId === Number(categoryId));
  if (search) {
    const q = String(search).toLowerCase();
    items = items.filter((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q));
  }
  if (isAvailable !== undefined && isAvailable !== '') {
    items = items.filter((i) => String(i.isAvailable) === String(isAvailable));
  }
  res.json(items);
});

app.get('/api/v1/menu-items/:id', (req, res) => {
  const item = menuItems.find((i) => i.menuItemId === Number(req.params.id));
  if (!item) return sendError(res, 404, `Menu item ${req.params.id} not found.`);
  res.json(item);
});

app.post('/api/v1/menu-items', (req, res) => {
  const { categoryId, name, sku, price, stockQty, isAvailable } = req.body;
  if (!name || !sku || Number(price) <= 0) return sendError(res, 400, 'Valid name, SKU, and positive price are required.');
  if (menuItems.some((m) => m.sku.toLowerCase() === sku.toLowerCase())) return sendError(res, 409, `SKU "${sku}" already exists.`);
  const created = {
    menuItemId: menuItems.length ? Math.max(...menuItems.map((m) => m.menuItemId)) + 1 : 1,
    categoryId: Number(categoryId),
    name: name.trim(),
    sku: sku.trim().toUpperCase(),
    price: Number(price),
    stockQty: Number(stockQty ?? 0),
    isAvailable: Boolean(isAvailable ?? true),
  };
  menuItems.push(created);
  res.status(201).json(created);
});

app.put('/api/v1/menu-items/:id', (req, res) => {
  const idx = menuItems.findIndex((m) => m.menuItemId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Menu item ${req.params.id} not found.`);
  menuItems[idx] = {
    menuItemId: Number(req.params.id),
    categoryId: Number(req.body.categoryId),
    name: req.body.name,
    sku: req.body.sku,
    price: Number(req.body.price),
    stockQty: Number(req.body.stockQty),
    isAvailable: Boolean(req.body.isAvailable),
  };
  res.json(menuItems[idx]);
});

app.patch('/api/v1/menu-items/:id', (req, res) => {
  const idx = menuItems.findIndex((m) => m.menuItemId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Menu item ${req.params.id} not found.`);
  menuItems[idx] = { ...menuItems[idx], ...req.body };
  res.json(menuItems[idx]);
});

app.delete('/api/v1/menu-items/:id', (req, res) => {
  const idx = menuItems.findIndex((m) => m.menuItemId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Menu item ${req.params.id} not found.`);
  menuItems.splice(idx, 1);
  res.status(204).send();
});

// --- ORDERS ---
app.get('/api/v1/orders', (req, res) => {
  let list = [...orders];
  if (req.query.status) list = list.filter((o) => o.status === req.query.status);
  res.json(list);
});

app.get('/api/v1/orders/:id', (req, res) => {
  const order = orders.find((o) => o.orderId === Number(req.params.id));
  if (!order) return sendError(res, 404, `Order ${req.params.id} not found.`);
  res.json(order);
});

app.post('/api/v1/orders', (req, res) => {
  const { customerName, items } = req.body;
  if (!customerName?.trim() || !items?.length) return sendError(res, 400, 'Customer/table name and at least one menu item are required.');
  const totalAmount = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const created = {
    orderId: orders.length ? Math.max(...orders.map((o) => o.orderId)) + 1 : 1001,
    customerName: customerName.trim(),
    status: 'Pending',
    totalAmount,
    items,
    createdAt: new Date().toISOString(),
  };
  items.forEach((line) => {
    const m = menuItems.find((x) => x.menuItemId === line.menuItemId);
    if (m) m.stockQty = Math.max(0, m.stockQty - line.quantity);
  });
  orders.unshift(created);
  res.status(201).json(created);
});

app.patch('/api/v1/orders/:id/status', (req, res) => {
  const idx = orders.findIndex((o) => o.orderId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Order ${req.params.id} not found.`);
  orders[idx].status = req.body.status;
  res.json(orders[idx]);
});

app.delete('/api/v1/orders/:id', (req, res) => {
  const idx = orders.findIndex((o) => o.orderId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Order ${req.params.id} not found.`);
  orders.splice(idx, 1);
  res.status(204).send();
});

// --- SUPPLIERS ---
app.get('/api/v1/suppliers', (req, res) => res.json(suppliers));

app.post('/api/v1/suppliers', (req, res) => {
  const { companyName, contactPerson, phone, email } = req.body;
  if (!companyName?.trim()) return sendError(res, 400, 'Company name is required.');
  const created = {
    supplierId: suppliers.length ? Math.max(...suppliers.map((s) => s.supplierId)) + 1 : 1,
    companyName: companyName.trim(),
    contactPerson: contactPerson || '',
    phone: phone || '',
    email: email || '',
  };
  suppliers.push(created);
  res.status(201).json(created);
});

app.patch('/api/v1/suppliers/:id', (req, res) => {
  const idx = suppliers.findIndex((s) => s.supplierId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Supplier ${req.params.id} not found.`);
  suppliers[idx] = { ...suppliers[idx], ...req.body };
  res.json(suppliers[idx]);
});

app.delete('/api/v1/suppliers/:id', (req, res) => {
  const idx = suppliers.findIndex((s) => s.supplierId === Number(req.params.id));
  if (idx === -1) return sendError(res, 404, `Supplier ${req.params.id} not found.`);
  suppliers.splice(idx, 1);
  res.status(204).send();
});

app.listen(3000, () => console.log('BistroFlow Live API running on http://localhost:3000/api/v1'));
