# StockPilot — Inventory & Sales Management

TECH4YOUTH Full Stack Capstone · React + Express + MySQL + JWT

## Features
- Register / login (JWT, bcrypt-hashed passwords). First account becomes **admin**, later accounts are **staff**.
- Roles: **admin** (everything) · **staff** (view stock, record sales, see own sales)
- Products: CRUD, SKU, category, price, cost, stock, per-product low-stock threshold, search, category filter, sort, pagination
- Categories: CRUD
- Sales: multi-item sale in a **database transaction** — stock is checked and deducted atomically, overselling is blocked
- Stock history: every initial/restock/adjustment/sale is logged in `stock_movements`
- Reports: dashboard cards, low-stock list, sales summary with date filters, daily revenue, top products
- Frontend: animated navbar/sidebar, page transitions, modals, toasts, skeleton loaders, empty/error states, responsive + mobile drawer

## Run locally
Requirements: Node 18+, MySQL 8 (or MariaDB 10.5+)

```bash
# 1. Backend
cd server
cp .env.example .env          # set DB_USER / DB_PASSWORD / JWT_SECRET
npm install
npm run seed                  # creates database + tables + demo data
npm run dev                   # http://localhost:5001

# 2. Frontend (new terminal)
cd client
cp .env.example .env          # VITE_API_URL=http://localhost:5001/api
npm install
npm run dev                   # http://localhost:5173
```

The server creates the database and tables automatically on start (`src/schema.sql`).
Demo logins (password `password123`): `admin@demo.com`, `staff@demo.com`

## API (all under `/api`, JSON; protected routes need `Authorization: Bearer <token>`)
| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Create account → `{token,user}` |
| POST | `/auth/login` | public | Login → `{token,user}` |
| GET | `/auth/me` | auth | Current user |
| GET | `/auth/users` | admin | List users |
| PATCH | `/auth/users/:id/role` | admin | Change role |
| GET | `/categories` | auth | List with product counts |
| POST/PUT/DELETE | `/categories[/:id]` | admin | Manage categories |
| GET | `/products?q=&category=&lowStock=true&sort=&order=&page=&limit=` | auth | Search/filter/paginate |
| GET | `/products/:id` | auth | Product + last 20 stock movements |
| POST/PUT/DELETE | `/products[/:id]` | admin | Manage products |
| POST | `/products/:id/restock` | admin | `{quantity}` add stock |
| GET | `/sales?from=&to=&page=&limit=` | auth | History (staff see own only) |
| GET | `/sales/:id` | auth | Sale with line items |
| POST | `/sales` | auth | `{customer_name?, items:[{product_id,quantity}]}` |
| GET | `/reports/dashboard` | auth | Dashboard totals |
| GET | `/reports/summary?from=&to=` | auth | Revenue, daily series, top products |
| GET | `/health` | public | Health check |

Errors return `{ "error": "message" }` with proper status codes (400 validation, 401 auth, 403 role, 404, 409 conflict such as insufficient stock or duplicate SKU).

## Database
`users` · `categories` · `products` · `sales` · `sale_items` · `stock_movements` (foreign keys, unique SKU, CHECK constraints on price/stock/quantity)

## Deploy
- Database: any managed MySQL (Railway, Aiven, PlanetScale-compatible). Set `DB_SSL=true` if the host requires TLS.
- Backend (Render / Railway): root `server`, start `npm start`, set env vars from `.env.example` (`CLIENT_ORIGIN` = your frontend URL).
- Frontend (Vercel / Netlify): root `client`, build `npm run build`, output `dist`, env `VITE_API_URL=https://<backend>/api`. Add a rewrite of all paths to `/index.html` for client-side routing.
