const path = require("path");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const { db, initializeDatabase } = require("./src/database");

const app = express();
const PORT = process.env.PORT || 4000;

initializeDatabase();

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "codealpha-social-dev-secret",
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

function currentUser(userId) {
  return db
    .prepare(
      `SELECT id, name, username, email, bio, avatar, created_at AS createdAt
       FROM users WHERE id = ?`
    )
    .get(userId);
}

function postComments(postId) {
  return db
    .prepare(
      `SELECT c.id, c.body, c.created_at AS createdAt,
        u.id AS authorId, u.name AS authorName, u.username AS authorUsername, u.avatar AS authorAvatar
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(postId);
}

function hydratePosts(posts, viewerId) {
  const liked = viewerId
    ? db.prepare("SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?")
    : null;
  const following = viewerId
    ? db.prepare("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?")
    : null;

  return posts.map((post) => ({
    ...post,
    likedByMe: Boolean(liked && liked.get(viewerId, post.id)),
    followingAuthor: Boolean(following && following.get(viewerId, post.authorId)),
    comments: postComments(post.id)
  }));
}

app.post("/api/register", (req, res) => {
  const { name, username, email, password, bio } = req.body;
  if (!name || !username || !email || !password) {
    return res.status(400).json({ error: "Name, username, email, and password are required." });
  }

  const normalizedUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (normalizedUsername.length < 3) {
    return res.status(400).json({ error: "Username must be at least 3 letters or numbers." });
  }

  const existing = db
    .prepare("SELECT id FROM users WHERE email = ? OR username = ?")
    .get(email.trim().toLowerCase(), normalizedUsername);
  if (existing) return res.status(409).json({ error: "Email or username is already taken." });

  const passwordHash = bcrypt.hashSync(password, 10);
  const avatar = `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(name)}`;
  const result = db
    .prepare(
      `INSERT INTO users (name, username, email, password_hash, bio, avatar)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      name.trim(),
      normalizedUsername,
      email.trim().toLowerCase(),
      passwordHash,
      (bio || "New to CodeAlpha Social.").trim(),
      avatar
    );

  req.session.userId = result.lastInsertRowid;
  res.status(201).json({ user: currentUser(req.session.userId) });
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
  res.json({ user: currentUser(user.id) });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ ok: true });
  });
});

app.get("/api/me", (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  res.json({ user: currentUser(req.session.userId) });
});

app.get("/api/users", (req, res) => {
  const viewerId = req.session.userId || 0;
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.username, u.bio, u.avatar,
        COUNT(DISTINCT f.follower_id) AS followers,
        EXISTS(
          SELECT 1 FROM follows fx
          WHERE fx.follower_id = ? AND fx.following_id = u.id
        ) AS followedByMe
       FROM users u
       LEFT JOIN follows f ON f.following_id = u.id
       GROUP BY u.id
       ORDER BY followers DESC, u.name`
    )
    .all(viewerId);
  res.json(users);
});

app.get("/api/users/:id", (req, res) => {
  const viewerId = req.session.userId || 0;
  const profile = db
    .prepare(
      `SELECT u.id, u.name, u.username, u.bio, u.avatar, u.created_at AS createdAt,
        COUNT(DISTINCT followers.follower_id) AS followers,
        COUNT(DISTINCT following.following_id) AS following,
        EXISTS(
          SELECT 1 FROM follows fx
          WHERE fx.follower_id = ? AND fx.following_id = u.id
        ) AS followedByMe
       FROM users u
       LEFT JOIN follows followers ON followers.following_id = u.id
       LEFT JOIN follows following ON following.follower_id = u.id
       WHERE u.id = ?
       GROUP BY u.id`
    )
    .get(viewerId, req.params.id);

  if (!profile) return res.status(404).json({ error: "User not found." });

  const posts = db
    .prepare(
      `SELECT p.id, p.body, p.image, p.created_at AS createdAt,
        u.id AS authorId, u.name AS authorName, u.username AS authorUsername, u.avatar AS authorAvatar,
        COUNT(DISTINCT l.user_id) AS likeCount,
        COUNT(DISTINCT c.id) AS commentCount
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       WHERE p.user_id = ?
       GROUP BY p.id
       ORDER BY p.created_at DESC`
    )
    .all(req.params.id);

  res.json({ profile, posts: hydratePosts(posts, req.session.userId) });
});

app.get("/api/posts", (req, res) => {
  const posts = db
    .prepare(
      `SELECT p.id, p.body, p.image, p.created_at AS createdAt,
        u.id AS authorId, u.name AS authorName, u.username AS authorUsername, u.avatar AS authorAvatar,
        COUNT(DISTINCT l.user_id) AS likeCount,
        COUNT(DISTINCT c.id) AS commentCount
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN likes l ON l.post_id = p.id
       LEFT JOIN comments c ON c.post_id = p.id
       GROUP BY p.id
       ORDER BY p.created_at DESC`
    )
    .all();
  res.json(hydratePosts(posts, req.session.userId));
});

app.post("/api/posts", requireLogin, (req, res) => {
  const { body, image } = req.body;
  if (!body || body.trim().length < 2) {
    return res.status(400).json({ error: "Post text is required." });
  }

  const result = db
    .prepare("INSERT INTO posts (user_id, body, image) VALUES (?, ?, ?)")
    .run(req.session.userId, body.trim(), (image || "").trim());
  res.status(201).json({ postId: result.lastInsertRowid });
});

app.post("/api/posts/:id/comments", requireLogin, (req, res) => {
  const { body } = req.body;
  const post = db.prepare("SELECT id FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found." });
  if (!body || body.trim().length < 1) {
    return res.status(400).json({ error: "Comment cannot be empty." });
  }

  db.prepare("INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)").run(
    req.params.id,
    req.session.userId,
    body.trim()
  );
  res.status(201).json({ comments: postComments(req.params.id) });
});

app.post("/api/posts/:id/like", requireLogin, (req, res) => {
  const post = db.prepare("SELECT id FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found." });

  const existing = db
    .prepare("SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?")
    .get(req.session.userId, req.params.id);

  if (existing) {
    db.prepare("DELETE FROM likes WHERE user_id = ? AND post_id = ?").run(
      req.session.userId,
      req.params.id
    );
  } else {
    db.prepare("INSERT INTO likes (user_id, post_id) VALUES (?, ?)").run(
      req.session.userId,
      req.params.id
    );
  }

  const likeCount = db.prepare("SELECT COUNT(*) AS count FROM likes WHERE post_id = ?").get(req.params.id).count;
  res.json({ liked: !existing, likeCount });
});

app.post("/api/users/:id/follow", requireLogin, (req, res) => {
  const followingId = Number(req.params.id);
  if (followingId === req.session.userId) {
    return res.status(400).json({ error: "You cannot follow yourself." });
  }

  const user = db.prepare("SELECT id FROM users WHERE id = ?").get(followingId);
  if (!user) return res.status(404).json({ error: "User not found." });

  const existing = db
    .prepare("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?")
    .get(req.session.userId, followingId);

  if (existing) {
    db.prepare("DELETE FROM follows WHERE follower_id = ? AND following_id = ?").run(
      req.session.userId,
      followingId
    );
  } else {
    db.prepare("INSERT INTO follows (follower_id, following_id) VALUES (?, ?)").run(
      req.session.userId,
      followingId
    );
  }

  const followers = db
    .prepare("SELECT COUNT(*) AS count FROM follows WHERE following_id = ?")
    .get(followingId).count;
  res.json({ followed: !existing, followers });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`CodeAlpha Social Media App running at http://localhost:${PORT}`);
});
