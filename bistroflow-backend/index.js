require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
};
const DB_NAME = process.env.DB_NAME || 'bistroflow_db';

let pool;

async function initDatabase() {
  const conn = await mysql.createConnection(dbConfig);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  await conn.end();

  pool = mysql.createPool({
    ...dbConfig,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      userId INT AUTO_INCREMENT PRIMARY KEY,
      fullName VARCHAR(150) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'Staff',
      isActive TINYINT(1) DEFAULT 1,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      categoryId INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      description TEXT,
      isActive TINYINT(1) DEFAULT 1
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_items (
      menuItemId INT AUTO_INCREMENT PRIMARY KEY,
      categoryId INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      sku VARCHAR(60) UNIQUE NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      stockQty INT DEFAULT 0,
      isAvailable TINYINT(1) DEFAULT 1,
      FOREIGN KEY (categoryId) REFERENCES categories(categoryId) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      orderId INT AUTO_INCREMENT PRIMARY KEY,
      customerName VARCHAR(150) NOT NULL,
      status VARCHAR(50) DEFAULT 'Pending',
      totalAmount DECIMAL(10, 2) NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      orderItemId INT AUTO_INCREMENT PRIMARY KEY,
      orderId INT NOT NULL,
      menuItemId INT NOT NULL,
      name VARCHAR(150) NOT NULL,
      quantity INT NOT NULL,
      unitPrice DECIMAL(10, 2) NOT NULL,
      FOREIGN KEY (orderId) REFERENCES orders(orderId) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS suppliers (
      supplierId INT AUTO_INCREMENT PRIMARY KEY,
      companyName VARCHAR(150) NOT NULL,
      contactPerson VARCHAR(120),
      phone VARCHAR(50),
      email VARCHAR(150)
    )
  `);

  const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM users');
  if (cnt === 0) {
    await pool.query(
      'INSERT INTO users (fullName, email, password, role, isActive) VALUES (?, ?, ?, ?, 1)',
      ['Admin Manager', 'admin@bistroflow.ph', 'password123', 'Admin']
    );

    await pool.query(`
      INSERT INTO categories (name, description, isActive) VALUES
      ('Hot Beverages', 'Coffee, espresso, and artisan teas', 1),
      ('Cold Beverages', 'Iced coffee, fruit shakes, and sodas', 1),
      ('Main Course', 'Rice meals, pasta, and grilled entrees', 1),
      ('Pastries & Desserts', 'Cakes, croissants, and sweet bars', 1)
    `);

    await pool.query(`
      INSERT INTO menu_items (categoryId, name, sku, price, stockQty, isAvailable) VALUES
      (1, 'Caramel Macchiato', 'BEV-001', 145.00, 40, 1),
      (2, 'Iced Matcha Latte', 'BEV-002', 155.00, 32, 1),
      (3, 'Grilled Chicken Pesto', 'FOOD-001', 265.00, 18, 1),
      (4, 'Mango Graham Bar', 'DES-001', 95.00, 25, 1)
    `);

    await pool.query(
      'INSERT INTO orders (orderId, customerName, status, totalAmount) VALUES (?, ?, ?, ?)',
      [1001, 'Table 04 - Walk-in', 'Preparing', 410.00]
    );
    await pool.query(`
      INSERT INTO order_items (orderId, menuItemId, name, quantity, unitPrice) VALUES
      (1001, 1, 'Caramel Macchiato', 1, 145.00),
      (1001, 3, 'Grilled Chicken Pesto', 1, 265.00)
    `);

    await pool.query(`
      INSERT INTO suppliers (companyName, contactPerson, phone, email) VALUES
      ('Visayas Coffee Roasters', 'Marco Reyes', '0917-555-0123', 'orders@visayascoffee.ph'),
      ('Leyte Fresh Produce Co.', 'Elena Cruz', '0918-555-0456', 'sales@leyteproduce.ph')
    `);
  }
}

const sendError = (res, statusCode, message) =>
  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: [message],
    timestamp: new Date().toISOString(),
  });

const formatMenuItem = (row) => ({
  ...row,
  price: Number(row.price),
  isAvailable: Boolean(row.isAvailable),
});

const formatCategory = (row) => ({
  ...row,
  isActive: Boolean(row.isActive),
});

app.post('/api/v1/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? AND password = ?', [email, password]);
    const user = rows[0];
    if (!user) return sendError(res, 401, 'Invalid email or password.');
    const safeUser = { userId: user.userId, fullName: user.fullName, email: user.email, role: user.role };
    const token = `live-jwt.${Buffer.from(user.email).toString('base64')}.sig`;
    res.json({ accessToken: token, user: safeUser });
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.post('/api/v1/auth/register', async (req, res) => {
  try {
    const { fullName, email, password, role = 'Staff' } = req.body;
    if (!fullName || !email || !password) return sendError(res, 400, 'All fields are required.');
    const [existing] = await pool.query('SELECT userId FROM users WHERE email = ?', [email]);
    if (existing.length) return sendError(res, 409, 'Email is already registered.');
    const [result] = await pool.query(
      'INSERT INTO users (fullName, email, password, role, isActive) VALUES (?, ?, ?, ?, 1)',
      [fullName, email, password, role]
    );
    res.status(201).json({ userId: result.insertId, fullName, email, role });
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/auth/me', async (req, res) => {
  try {
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) return sendError(res, 401, 'Unauthorized. Missing JWT token.');
    const [rows] = await pool.query('SELECT userId, fullName, email, role FROM users LIMIT 1');
    res.json(rows[0]);
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/categories', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories');
    res.json(rows.map(formatCategory));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/categories/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories WHERE categoryId = ?', [Number(req.params.id)]);
    if (!rows.length) return sendError(res, 404, `Category ${req.params.id} not found.`);
    res.json(formatCategory(rows[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/categories/:id/menu-items', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM menu_items WHERE categoryId = ?', [Number(req.params.id)]);
    res.json(rows.map(formatMenuItem));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.post('/api/v1/categories', async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim()) return sendError(res, 400, 'Category name is required.');
    const [result] = await pool.query(
      'INSERT INTO categories (name, description, isActive) VALUES (?, ?, 1)',
      [name.trim(), description || '']
    );
    const [rows] = await pool.query('SELECT * FROM categories WHERE categoryId = ?', [result.insertId]);
    res.status(201).json(formatCategory(rows[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.patch('/api/v1/categories/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM categories WHERE categoryId = ?', [id]);
    if (!rows.length) return sendError(res, 404, `Category ${id} not found.`);
    const u = { ...rows[0], ...req.body };
    await pool.query(
      'UPDATE categories SET name = ?, description = ?, isActive = ? WHERE categoryId = ?',
      [u.name, u.description, u.isActive ? 1 : 0, id]
    );
    const [updated] = await pool.query('SELECT * FROM categories WHERE categoryId = ?', [id]);
    res.json(formatCategory(updated[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.delete('/api/v1/categories/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM categories WHERE categoryId = ?', [Number(req.params.id)]);
    if (!result.affectedRows) return sendError(res, 404, `Category ${req.params.id} not found.`);
    res.status(204).send();
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/menu-items', async (req, res) => {
  try {
    let sql = 'SELECT * FROM menu_items WHERE 1=1';
    const params = [];
    const { categoryId, search, isAvailable } = req.query;
    if (categoryId) {
      sql += ' AND categoryId = ?';
      params.push(Number(categoryId));
    }
    if (search) {
      sql += ' AND (LOWER(name) LIKE ? OR LOWER(sku) LIKE ?)';
      const q = `%${String(search).toLowerCase()}%`;
      params.push(q, q);
    }
    if (isAvailable !== undefined && isAvailable !== '') {
      sql += ' AND isAvailable = ?';
      params.push(String(isAvailable) === 'true' ? 1 : 0);
    }
    const [rows] = await pool.query(sql, params);
    res.json(rows.map(formatMenuItem));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/menu-items/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM menu_items WHERE menuItemId = ?', [Number(req.params.id)]);
    if (!rows.length) return sendError(res, 404, `Menu item ${req.params.id} not found.`);
    res.json(formatMenuItem(rows[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.post('/api/v1/menu-items', async (req, res) => {
  try {
    const { categoryId, name, sku, price, stockQty, isAvailable } = req.body;
    if (!name || !sku || Number(price) <= 0) return sendError(res, 400, 'Valid name, SKU, and positive price are required.');
    const [dup] = await pool.query('SELECT menuItemId FROM menu_items WHERE LOWER(sku) = ?', [sku.trim().toLowerCase()]);
    if (dup.length) return sendError(res, 409, `SKU "${sku}" already exists.`);
    const [result] = await pool.query(
      'INSERT INTO menu_items (categoryId, name, sku, price, stockQty, isAvailable) VALUES (?, ?, ?, ?, ?, ?)',
      [Number(categoryId), name.trim(), sku.trim().toUpperCase(), Number(price), Number(stockQty ?? 0), (isAvailable ?? true) ? 1 : 0]
    );
    const [rows] = await pool.query('SELECT * FROM menu_items WHERE menuItemId = ?', [result.insertId]);
    res.status(201).json(formatMenuItem(rows[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.put('/api/v1/menu-items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM menu_items WHERE menuItemId = ?', [id]);
    if (!rows.length) return sendError(res, 404, `Menu item ${id} not found.`);
    await pool.query(
      'UPDATE menu_items SET categoryId = ?, name = ?, sku = ?, price = ?, stockQty = ?, isAvailable = ? WHERE menuItemId = ?',
      [Number(req.body.categoryId), req.body.name, req.body.sku, Number(req.body.price), Number(req.body.stockQty), req.body.isAvailable ? 1 : 0, id]
    );
    const [updated] = await pool.query('SELECT * FROM menu_items WHERE menuItemId = ?', [id]);
    res.json(formatMenuItem(updated[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.patch('/api/v1/menu-items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM menu_items WHERE menuItemId = ?', [id]);
    if (!rows.length) return sendError(res, 404, `Menu item ${id} not found.`);
    const u = { ...rows[0], ...req.body };
    await pool.query(
      'UPDATE menu_items SET categoryId = ?, name = ?, sku = ?, price = ?, stockQty = ?, isAvailable = ? WHERE menuItemId = ?',
      [Number(u.categoryId), u.name, u.sku, Number(u.price), Number(u.stockQty), u.isAvailable ? 1 : 0, id]
    );
    const [updated] = await pool.query('SELECT * FROM menu_items WHERE menuItemId = ?', [id]);
    res.json(formatMenuItem(updated[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.delete('/api/v1/menu-items/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM menu_items WHERE menuItemId = ?', [Number(req.params.id)]);
    if (!result.affectedRows) return sendError(res, 404, `Menu item ${req.params.id} not found.`);
    res.status(204).send();
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

async function hydrateOrder(order) {
  const [items] = await pool.query(
    'SELECT menuItemId, name, quantity, unitPrice FROM order_items WHERE orderId = ?',
    [order.orderId]
  );
  return {
    ...order,
    totalAmount: Number(order.totalAmount),
    items: items.map((i) => ({ ...i, unitPrice: Number(i.unitPrice) })),
  };
}

app.get('/api/v1/orders', async (req, res) => {
  try {
    const [rows] = req.query.status
      ? await pool.query('SELECT * FROM orders WHERE status = ? ORDER BY orderId DESC', [req.query.status])
      : await pool.query('SELECT * FROM orders ORDER BY orderId DESC');
    const hydrated = await Promise.all(rows.map(hydrateOrder));
    res.json(hydrated);
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/orders/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM orders WHERE orderId = ?', [Number(req.params.id)]);
    if (!rows.length) return sendError(res, 404, `Order ${req.params.id} not found.`);
    res.json(await hydrateOrder(rows[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.post('/api/v1/orders', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { customerName, items } = req.body;
    if (!customerName?.trim() || !items?.length) {
      conn.release();
      return sendError(res, 400, 'Customer/table name and at least one menu item are required.');
    }
    const totalAmount = items.reduce((sum, i) => sum + Number(i.unitPrice) * Number(i.quantity), 0);

    await conn.beginTransaction();
    const [orderRes] = await conn.query(
      'INSERT INTO orders (customerName, status, totalAmount) VALUES (?, ?, ?)',
      [customerName.trim(), 'Pending', totalAmount]
    );
    const orderId = orderRes.insertId;

    for (const line of items) {
      await conn.query(
        'INSERT INTO order_items (orderId, menuItemId, name, quantity, unitPrice) VALUES (?, ?, ?, ?, ?)',
        [orderId, line.menuItemId, line.name, line.quantity, line.unitPrice]
      );
      await conn.query(
        'UPDATE menu_items SET stockQty = GREATEST(0, stockQty - ?) WHERE menuItemId = ?',
        [line.quantity, line.menuItemId]
      );
    }
    await conn.commit();
    conn.release();

    const [rows] = await pool.query('SELECT * FROM orders WHERE orderId = ?', [orderId]);
    res.status(201).json(await hydrateOrder(rows[0]));
  } catch (err) {
    await conn.rollback();
    conn.release();
    sendError(res, 500, err.message);
  }
});

app.patch('/api/v1/orders/:id/status', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('UPDATE orders SET status = ? WHERE orderId = ?', [req.body.status, id]);
    if (!result.affectedRows) return sendError(res, 404, `Order ${id} not found.`);
    const [rows] = await pool.query('SELECT * FROM orders WHERE orderId = ?', [id]);
    res.json(await hydrateOrder(rows[0]));
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.delete('/api/v1/orders/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM orders WHERE orderId = ?', [Number(req.params.id)]);
    if (!result.affectedRows) return sendError(res, 404, `Order ${req.params.id} not found.`);
    res.status(204).send();
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.get('/api/v1/suppliers', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM suppliers');
    res.json(rows);
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.post('/api/v1/suppliers', async (req, res) => {
  try {
    const { companyName, contactPerson, phone, email } = req.body;
    if (!companyName?.trim()) return sendError(res, 400, 'Company name is required.');
    const [result] = await pool.query(
      'INSERT INTO suppliers (companyName, contactPerson, phone, email) VALUES (?, ?, ?, ?)',
      [companyName.trim(), contactPerson || '', phone || '', email || '']
    );
    const [rows] = await pool.query('SELECT * FROM suppliers WHERE supplierId = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.patch('/api/v1/suppliers/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM suppliers WHERE supplierId = ?', [id]);
    if (!rows.length) return sendError(res, 404, `Supplier ${id} not found.`);
    const u = { ...rows[0], ...req.body };
    await pool.query(
      'UPDATE suppliers SET companyName = ?, contactPerson = ?, phone = ?, email = ? WHERE supplierId = ?',
      [u.companyName, u.contactPerson, u.phone, u.email, id]
    );
    const [updated] = await pool.query('SELECT * FROM suppliers WHERE supplierId = ?', [id]);
    res.json(updated[0]);
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

app.delete('/api/v1/suppliers/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM suppliers WHERE supplierId = ?', [Number(req.params.id)]);
    if (!result.affectedRows) return sendError(res, 404, `Supplier ${req.params.id} not found.`);
    res.status(204).send();
  } catch (err) {
    sendError(res, 500, err.message);
  }
});

const PORT = Number(process.env.PORT || 3000);
initDatabase()
  .then(() => {
    app.listen(PORT, () => console.log(`BistroFlow Live API + MySQL (${DB_NAME}) running on http://localhost:${PORT}/api/v1`));
  })
  .catch((err) => {
    console.error('Failed to connect to MySQL:', err.message);
    process.exit(1);
  });
