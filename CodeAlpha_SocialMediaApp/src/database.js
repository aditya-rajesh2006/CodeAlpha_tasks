const path = require("path");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");

const db = new Database(path.join(__dirname, "..", "social.db"));

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      bio TEXT NOT NULL,
      avatar TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      image TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS likes (
      user_id INTEGER NOT NULL,
      post_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, post_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (post_id) REFERENCES posts(id)
    );

    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id),
      FOREIGN KEY (following_id) REFERENCES users(id)
    );
  `);

  const userCount = db.prepare("SELECT COUNT(*) AS count FROM users").get().count;
  if (userCount > 0) return;

  const passwordHash = bcrypt.hashSync("password123", 10);
  const insertUser = db.prepare(`
    INSERT INTO users (name, username, email, password_hash, bio, avatar)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const users = [
    ["Aarav Mehta", "aarav", "aarav@example.com", "Frontend developer sharing UI experiments and daily learning notes."],
    ["Mira Kapoor", "mira", "mira@example.com", "Product designer who loves clean interfaces, community, and coffee."],
    ["Dev Singh", "dev", "dev@example.com", "Backend learner building APIs, databases, and small weekend projects."],
    ["Nisha Rao", "nisha", "nisha@example.com", "Student, photographer, and creator of tiny visual stories."]
  ];

  users.forEach(([name, username, email, bio]) => {
    insertUser.run(
      name,
      username,
      email,
      passwordHash,
      bio,
      `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(name)}`
    );
  });

  const insertPost = db.prepare("INSERT INTO posts (user_id, body, image) VALUES (?, ?, ?)");
  insertPost.run(
    1,
    "Finished a responsive card layout today. Small polish details make the whole interface feel calmer.",
    "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80"
  );
  insertPost.run(
    2,
    "Design note: a good feed should feel fast to scan and still leave room for personality.",
    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=80"
  );
  insertPost.run(
    3,
    "SQLite plus Express is perfect for quick full-stack prototypes. Less setup, more building.",
    ""
  );
  insertPost.run(
    4,
    "Golden hour walk, then a quick edit session. Posting one frame from today.",
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80"
  );

  const insertComment = db.prepare("INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)");
  insertComment.run(1, 2, "The spacing looks really nice.");
  insertComment.run(1, 3, "Saving this idea for my dashboard project.");
  insertComment.run(2, 1, "Exactly. Scanability first.");
  insertComment.run(4, 2, "Beautiful colors.");

  const insertLike = db.prepare("INSERT INTO likes (user_id, post_id) VALUES (?, ?)");
  [
    [2, 1],
    [3, 1],
    [1, 2],
    [4, 2],
    [1, 4],
    [2, 4]
  ].forEach((like) => insertLike.run(...like));

  const insertFollow = db.prepare("INSERT INTO follows (follower_id, following_id) VALUES (?, ?)");
  [
    [1, 2],
    [1, 3],
    [2, 1],
    [3, 1],
    [4, 2],
    [2, 4]
  ].forEach((follow) => insertFollow.run(...follow));
}

module.exports = { db, initializeDatabase };
