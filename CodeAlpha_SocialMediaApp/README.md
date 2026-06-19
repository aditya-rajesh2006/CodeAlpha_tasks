# CodeAlpha Social Media App

A basic full-stack social media application built with Express, SQLite, HTML, CSS, and JavaScript. The app includes authentication, a feed, posts, comments, likes, profiles, and follow/unfollow behavior.

## Features

- Register, login, logout, and current-user session handling
- Feed with posts from all users
- Create text posts with optional image URLs
- Like and unlike posts
- Add comments to posts
- Browse users on the people page
- View user profiles with their posts and follower counts
- Follow and unfollow users
- SQLite database with seeded users, posts, comments, likes, and follows

## Tech Stack

- Node.js
- Express.js
- SQLite using `better-sqlite3`
- `express-session` for authentication sessions
- `bcryptjs` for password hashing
- Vanilla HTML, CSS, and JavaScript frontend

## Project Structure

```text
CodeAlpha_SocialMediaApp/
  public/          Static frontend pages, styles, and browser scripts
  src/
    database.js    SQLite connection, table setup, and seed data
  social.db        Local SQLite database
  server.js        Express server and API routes
  package.json     Dependencies and scripts
```

## Getting Started

Install dependencies:

```bash
npm install
```

Start the server:

```bash
npm start
```

The app runs at:

```text
http://localhost:4000
```

You can also run:

```bash
npm run dev
```

## Demo Accounts

The database seeds these users when it is empty. Each demo user uses the same password:

```text
password123
```

| Name | Username | Email |
| --- | --- | --- |
| Aarav Mehta | `aarav` | `aarav@example.com` |
| Mira Kapoor | `mira` | `mira@example.com` |
| Dev Singh | `dev` | `dev@example.com` |
| Nisha Rao | `nisha` | `nisha@example.com` |

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | Server port | `4000` |
| `SESSION_SECRET` | Secret used for session cookies | `codealpha-social-dev-secret` |

## Main Pages

- `/` - Main feed
- `/people.html` - Browse users
- `/profile.html` - User profile view
- `/login.html` - Login and registration

## API Routes

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/register` | Create a user account |
| `POST` | `/api/login` | Log in |
| `POST` | `/api/logout` | Log out |
| `GET` | `/api/me` | Get current session user |
| `GET` | `/api/users` | List users with follower details |
| `GET` | `/api/users/:id` | Get a user's profile and posts |
| `GET` | `/api/posts` | List feed posts |
| `POST` | `/api/posts` | Create a post, login required |
| `POST` | `/api/posts/:id/comments` | Add a comment, login required |
| `POST` | `/api/posts/:id/like` | Toggle like, login required |
| `POST` | `/api/users/:id/follow` | Toggle follow, login required |

## Notes

- The database is created and initialized automatically when the server starts.
- Seed data is inserted only when the `users` table is empty.
- User avatars are generated with DiceBear initials URLs.
