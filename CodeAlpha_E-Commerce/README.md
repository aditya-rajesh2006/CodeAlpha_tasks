# CodeAlpha E-Commerce

A basic full-stack e-commerce website built with Express, SQLite, HTML, CSS, and JavaScript. The app includes product browsing, user authentication, cart checkout, order creation, and order history.

## Features

- Product catalog with seeded sample products
- Product detail pages
- Register, login, logout, and current-user session handling
- Shopping cart stored in the browser
- Authenticated checkout with shipping details
- Order history for logged-in users
- SQLite database with products, users, orders, and order items

## Tech Stack

- Node.js
- Express.js
- SQLite using `better-sqlite3`
- `express-session` for authentication sessions
- `bcryptjs` for password hashing
- Vanilla HTML, CSS, and JavaScript frontend

## Project Structure

```text
CodeAlpha_E-Commerce/
  public/          Static frontend pages, styles, and browser scripts
  src/
    database.js    SQLite connection, table setup, and product seed data
  commerce.db      Local SQLite database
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
http://localhost:3000
```

You can also run:

```bash
npm run dev
```

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | Server port | `3000` |
| `SESSION_SECRET` | Secret used for session cookies | `codealpha-commerce-dev-secret` |

## Main Pages

- `/` - Product catalog
- `/product.html` - Product details
- `/cart.html` - Shopping cart and checkout
- `/orders.html` - Logged-in user's order history
- `/login.html` - Login and registration

## API Routes

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/products` | List all products |
| `GET` | `/api/products/:id` | Get one product |
| `POST` | `/api/register` | Create a user account |
| `POST` | `/api/login` | Log in |
| `POST` | `/api/logout` | Log out |
| `GET` | `/api/me` | Get current session user |
| `POST` | `/api/orders` | Create an order, login required |
| `GET` | `/api/orders` | List current user's orders, login required |

## Notes

- The database is created and initialized automatically when the server starts.
- Sample products are inserted only when the `products` table is empty.
- Checkout reduces product stock in the SQLite database.
