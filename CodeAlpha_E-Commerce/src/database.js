const path = require("path");
const Database = require("better-sqlite3");

const db = new Database(path.join(__dirname, "..", "commerce.db"));

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT NOT NULL,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Processing',
      shipping_address TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_phone TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  const productCount = db.prepare("SELECT COUNT(*) AS count FROM products").get().count;
  if (productCount === 0) {
    const insert = db.prepare(`
      INSERT INTO products
        (name, category, price, image, short_description, description, stock)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const products = [
      [
        "Aurora Wireless Headphones",
        "Audio",
        89.99,
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
        "Noise-isolating headphones with rich everyday sound.",
        "Soft ear cushions, 32-hour battery life, Bluetooth 5.3, and balanced drivers make these headphones a reliable choice for work, travel, and focused listening.",
        18
      ],
      [
        "Luma Smart Watch",
        "Wearables",
        129.99,
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
        "Track activity, messages, heart rate, and sleep.",
        "A lightweight smartwatch with a bright display, health tracking, notification sync, workout modes, and multi-day battery life.",
        22
      ],
      [
        "Nomad Daypack",
        "Bags",
        64.5,
        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
        "A durable backpack for commutes and short trips.",
        "Water-resistant fabric, padded laptop storage, hidden security pocket, and organized interior compartments keep daily essentials easy to carry.",
        30
      ],
      [
        "Pixel Desk Lamp",
        "Home",
        42.0,
        "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
        "Adjustable LED task lamp with warm and cool modes.",
        "A compact aluminum lamp with dimming controls, three color temperatures, and a flexible arm for reading, studying, and desk work.",
        16
      ],
      [
        "BrewMate Travel Mug",
        "Kitchen",
        27.95,
        "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80",
        "Insulated stainless steel mug for hot or iced drinks.",
        "Double-wall insulation, a spill-resistant lid, and a cup-holder friendly shape make this mug ready for daily coffee runs.",
        40
      ],
      [
        "Focus Mechanical Keyboard",
        "Accessories",
        74.25,
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
        "Compact mechanical keyboard with tactile switches.",
        "A 75 percent layout, white backlighting, hot-swap support, and sturdy keycaps give this keyboard a crisp typing feel without taking over the desk.",
        12
      ]
    ];

    products.forEach((product) => insert.run(...product));
  }
}

module.exports = { db, initializeDatabase };
