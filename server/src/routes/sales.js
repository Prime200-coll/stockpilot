import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, wrap, HttpError } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// GET /api/sales?from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&limit=10
router.get(
  '/',
  wrap(async (req, res) => {
    const { from, to } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const where = [];
    const params = [];
    if (from) {
      where.push('s.created_at >= ?');
      params.push(`${from} 00:00:00`);
    }
    if (to) {
      where.push('s.created_at <= ?');
      params.push(`${to} 23:59:59`);
    }
    // Staff only see their own sales; admins see everything
    if (req.user.role !== 'admin') {
      where.push('s.user_id = ?');
      params.push(req.user.id);
    }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM sales s ${w}`, params);
    const [rows] = await pool.query(
      `SELECT s.id, s.customer_name, s.total, s.created_at, u.name AS sold_by,
              (SELECT COALESCE(SUM(quantity),0) FROM sale_items WHERE sale_id = s.id) AS items
       FROM sales s JOIN users u ON u.id = s.user_id
       ${w} ORDER BY s.created_at DESC, s.id DESC LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit]
    );
    res.json({ items: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  })
);

router.get(
  '/:id',
  wrap(async (req, res) => {
    const [[sale]] = await pool.query(
      `SELECT s.*, u.name AS sold_by FROM sales s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
      [req.params.id]
    );
    if (!sale) throw new HttpError(404, 'Sale not found');
    if (req.user.role !== 'admin' && sale.user_id !== req.user.id) throw new HttpError(403, 'Not allowed');
    const [items] = await pool.query(
      `SELECT si.*, p.name, p.sku FROM sale_items si JOIN products p ON p.id = si.product_id WHERE si.sale_id = ?`,
      [req.params.id]
    );
    res.json({ ...sale, items });
  })
);

// Body: { customer_name?, items: [{ product_id, quantity }] }
// Runs in a transaction: stock is checked + decremented atomically.
router.post(
  '/',
  wrap(async (req, res) => {
    const { customer_name, items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'Add at least one item to the sale');
    const merged = new Map();
    for (const it of items) {
      const pid = Number(it.product_id);
      const qty = Number(it.quantity);
      if (!Number.isInteger(pid) || pid < 1) throw new HttpError(400, 'Invalid product in sale');
      if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'Quantity must be a whole number of at least 1');
      merged.set(pid, (merged.get(pid) || 0) + qty);
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      let total = 0;
      const lines = [];
      for (const [pid, qty] of [...merged.entries()].sort((a, b) => a[0] - b[0])) {
        const [[p]] = await conn.query('SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE', [pid]);
        if (!p) throw new HttpError(404, `Product ${pid} not found`);
        if (p.stock < qty) throw new HttpError(409, `Not enough stock for "${p.name}" (only ${p.stock} left)`);
        total += p.price * qty;
        lines.push({ pid, qty, price: p.price });
      }
      total = Math.round(total * 100) / 100;
      const [sale] = await conn.query('INSERT INTO sales (user_id, customer_name, total) VALUES (?,?,?)', [
        req.user.id,
        customer_name ? String(customer_name).trim().slice(0, 120) : null,
        total,
      ]);
      for (const l of lines) {
        await conn.query('INSERT INTO sale_items (sale_id, product_id, quantity, unit_price) VALUES (?,?,?,?)', [
          sale.insertId,
          l.pid,
          l.qty,
          l.price,
        ]);
        await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [l.qty, l.pid]);
        await conn.query(
          'INSERT INTO stock_movements (product_id, change_qty, reason, user_id) VALUES (?,?,?,?)',
          [l.pid, -l.qty, 'sale', req.user.id]
        );
      }
      await conn.commit();
      res.status(201).json({ id: sale.insertId, total });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  })
);

export default router;
