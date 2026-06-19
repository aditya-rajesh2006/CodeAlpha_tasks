const path = require("path");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const { db, initializeDatabase } = require("./src/database");

const app = express();
const PORT = process.env.PORT || 3000;

initializeDatabase();

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "codealpha-commerce-dev-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24
    }
  })
);
app.use(express.static(path.join(__dirname, "public")));

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Please log in first." });
  }
  next();
}

function getCurrentUser(userId) {
  return db
    .prepare("SELECT id, name, email, created_at AS createdAt FROM users WHERE id = ?")
    .get(userId);
}

app.get("/api/products", (req, res) => {
  const products = db
    .prepare(
      "SELECT id, name, category, price, image, short_description AS shortDescription FROM products ORDER BY id"
    )
    .all();
  res.json(products);
});

app.get("/api/products/:id", (req, res) => {
  const product = db
    .prepare(
      `SELECT id, name, category, price, image,
        short_description AS shortDescription,
        description, stock
       FROM products WHERE id = ?`
    )
    .get(req.params.id);

  if (!product) return res.status(404).json({ error: "Product not found." });
  res.json(product);
});

app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return res.status(409).json({ error: "Email is already registered." });

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
    .run(name.trim(), email.trim().toLowerCase(), passwordHash);

  req.session.userId = result.lastInsertRowid;
  res.status(201).json({ user: getCurrentUser(req.session.userId) });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const user = db
    .prepare("SELECT id, password_hash AS passwordHash FROM users WHERE email = ?")
    .get((email || "").trim().toLowerCase());

  if (!user || !bcrypt.compareSync(password || "", user.passwordHash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  req.session.userId = user.id;
  res.json({ user: getCurrentUser(user.id) });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ ok: true });
  });
});

app.get("/api/me", (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  res.json({ user: getCurrentUser(req.session.userId) });
});

app.post("/api/orders", requireLogin, (req, res) => {
  const { items, shipping } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Your cart is empty." });
  }
  if (!shipping || !shipping.address || !shipping.city || !shipping.phone) {
    return res.status(400).json({ error: "Shipping address, city, and phone are required." });
  }

  const normalized = items.map((item) => ({
    productId: Number(item.productId),
    quantity: Math.max(1, Number(item.quantity || 1))
  }));

  const productIds = normalized.map((item) => item.productId);
  const placeholders = productIds.map(() => "?").join(",");
  const products = db
    .prepare(`SELECT id, name, price, stock FROM products WHERE id IN (${placeholders})`)
    .all(...productIds);
  const productMap = new Map(products.map((product) => [product.id, product]));

  for (const item of normalized) {
    const product = productMap.get(item.productId);
    if (!product) return res.status(400).json({ error: "One or more products no longer exist." });
    if (product.stock < item.quantity) {
      return res.status(400).json({ error: `${product.name} has only ${product.stock} left.` });
    }
  }

  const createOrder = db.transaction(() => {
    const total = normalized.reduce((sum, item) => {
      const product = productMap.get(item.productId);
      return sum + product.price * item.quantity;
    }, 0);

    const orderResult = db
      .prepare(
        `INSERT INTO orders
          (user_id, total, shipping_address, shipping_city, shipping_phone)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(
        req.session.userId,
        total,
        shipping.address.trim(),
        shipping.city.trim(),
        shipping.phone.trim()
      );

    const insertItem = db.prepare(
      "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)"
    );
    const updateStock = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?");

    normalized.forEach((item) => {
      const product = productMap.get(item.productId);
      insertItem.run(orderResult.lastInsertRowid, item.productId, item.quantity, product.price);
      updateStock.run(item.quantity, item.productId);
    });

    return orderResult.lastInsertRowid;
  });

  const orderId = createOrder();
  res.status(201).json({ orderId });
});

app.get("/api/orders", requireLogin, (req, res) => {
  const orders = db
    .prepare(
      `SELECT id, total, status, created_at AS createdAt,
        shipping_address AS shippingAddress,
        shipping_city AS shippingCity,
        shipping_phone AS shippingPhone
       FROM orders WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(req.session.userId);

  const itemsForOrder = db.prepare(
    `SELECT oi.quantity, oi.price, p.name, p.image
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?`
  );

  res.json(
    orders.map((order) => ({
      ...order,
      items: itemsForOrder.all(order.id)
    }))
  );
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`CodeAlpha E-Commerce running at http://localhost:${PORT}`);
});
