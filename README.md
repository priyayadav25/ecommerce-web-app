# E-Commerce Web Applications

A basic online store with separate customer and administrator features.

Built during the Full Stack Development internship at **Thiranex EduTech LLP** (June 2026) — Priya Yadav.

## Features
- Product catalogue with search, category and max-price filters
- Shopping cart with quantity controls and total
- User login/registration and order placement (JWT)
- Role-based access: Admin can add, edit, delete products and view all orders
- Customers can view their own orders

## Tech Stack
React.js (via CDN), HTML, CSS, JavaScript · Node.js, Express.js · MongoDB, Mongoose · JWT, bcryptjs

## API Endpoints
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/products` | Public (search, category, maxPrice) |
| POST / PUT / DELETE | `/api/products`, `/api/products/:id` | Admin |
| POST | `/api/orders` | Logged-in user |
| GET | `/api/orders/my` | Logged-in user |
| GET | `/api/orders` | Admin |


## Demo admin login
On first start the server creates an admin: **admin@shop.com / admin123** (change this before any real use).

## How to run
1. Install [Node.js](https://nodejs.org) (v18+) and have MongoDB running locally, or use a free [MongoDB Atlas](https://www.mongodb.com/atlas) connection string.
2. In this folder run:
   ```bash
   npm install
   npm start
   ```
3. To use MongoDB Atlas, set the `MONGO_URI` environment variable before starting (also optional: `JWT_SECRET`, `PORT`). See `.env.example`.
4. Open **http://localhost:5000** in the browser.
