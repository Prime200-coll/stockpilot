import bcrypt from 'bcrypt';
import { pool, initDb } from './db.js';

await initDb();

const [[{ c }]] = await pool.query('SELECT COUNT(*) AS c FROM users');
if (c > 0) {
  console.log('Database already has data — skipping seed.');
  process.exit(0);
}

const hash = await bcrypt.hash('password123', 10);
const [a] = await pool.query("INSERT INTO users (name,email,password_hash,role) VALUES ('Admin User','admin@demo.com',?,'admin')", [hash]);
const [s] = await pool.query("INSERT INTO users (name,email,password_hash,role) VALUES ('Staff User','staff@demo.com',?,'staff')", [hash]);

const cats = ['Electronics', 'Groceries', 'Clothing', 'Stationery'];
const catIds = {};
for (const n of cats) {
  const [r] = await pool.query('INSERT INTO categories (name) VALUES (?)', [n]);
  catIds[n] = r.insertId;
}

const products = [
  ['Wireless Mouse', 'EL-001', 'Electronics', 8500, 5500, 40, 8],
  ['USB-C Cable', 'EL-002', 'Electronics', 3500, 1800, 3, 10],
  ['Bluetooth Speaker', 'EL-003', 'Electronics', 22000, 15000, 14, 5],
  ['Rice 5kg', 'GR-001', 'Groceries', 9500, 7800, 60, 15],
  ['Vegetable Oil 1L', 'GR-002', 'Groceries', 3200, 2500, 4, 12],
  ['Cotton T-Shirt', 'CL-001', 'Clothing', 6000, 3000, 35, 10],
  ['Denim Jeans', 'CL-002', 'Clothing', 14500, 9000, 18, 6],
  ['A4 Notebook', 'ST-001', 'Stationery', 1200, 600, 120, 25],
  ['Ballpoint Pens (12)', 'ST-002', 'Stationery', 1800, 900, 2, 15],
];
const pid = [];
for (const [name, sku, cat, price, cost, stock, th] of products) {
  const [r] = await pool.query(
    'INSERT INTO products (name,sku,category_id,price,cost,stock,low_stock_threshold) VALUES (?,?,?,?,?,?,?)',
    [name, sku, catIds[cat], price, cost, stock, th]
  );
  pid.push({ id: r.insertId, price });
  await pool.query("INSERT INTO stock_movements (product_id, change_qty, reason, user_id) VALUES (?,?,'initial',?)", [r.insertId, stock, a.insertId]);
}

// Back-dated sales across the last 10 days so reports have data
for (let d = 9; d >= 0; d--) {
  const n = 1 + (d % 3);
  for (let i = 0; i < n; i++) {
    const p1 = pid[(d + i) % pid.length];
    const p2 = pid[(d * 2 + i + 3) % pid.length];
    const q1 = 1 + ((d + i) % 3);
    const q2 = 1 + (i % 2);
    const total = p1.price * q1 + (p1.id !== p2.id ? p2.price * q2 : 0);
    const [sale] = await pool.query(
      'INSERT INTO sales (user_id, customer_name, total, created_at) VALUES (?,?,?, DATE_SUB(NOW(), INTERVAL ? DAY))',
      [i % 2 ? s.insertId : a.insertId, ['Walk-in', 'Ada Obi', 'Chidi Eze', null][(d + i) % 4], total, d]
    );
    await pool.query('INSERT INTO sale_items (sale_id,product_id,quantity,unit_price) VALUES (?,?,?,?)', [sale.insertId, p1.id, q1, p1.price]);
    if (p1.id !== p2.id) await pool.query('INSERT INTO sale_items (sale_id,product_id,quantity,unit_price) VALUES (?,?,?,?)', [sale.insertId, p2.id, q2, p2.price]);
  }
}

console.log('Seeded. Demo logins: admin@demo.com / password123  and  staff@demo.com / password123');
process.exit(0);
