import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole, wrap, HttpError } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

const SORTS = {
  name: 'p.name',
  price: 'p.price',
  stock: 'p.stock',
  newest: 'p.created_at',
};

// GET /api/products?q=&category=&lowStock=true&sort=name&order=asc&page=1&limit=10
router.get(
  '/',
  wrap(async (req, res) => {
    const { q, category, lowStock, sort = 'name', order = 'asc' } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));

    const where = [];
    const params = [];
    if (q) {
      where.push('(p.name LIKE ? OR p.sku LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
    if (category) {
      where.push('p.category_id = ?');
      params.push(category);
    }
    if (lowStock === 'true') where.push('p.stock <= p.low_stock_threshold');
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const orderBy = `${SORTS[sort] || 'p.name'} ${order === 'desc' ? 'DESC' : 'ASC'}`;

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM products p ${w}`, params);
    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, (p.stock <= p.low_stock_threshold) AS is_low
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       ${w} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit]
    );
    res.json({
      items: rows.map((r) => ({ ...r, is_low: !!r.is_low })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

router.get(
  '/:id',
  wrap(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name FROM products p
       LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`,
      [req.params.id]
    );
    if (!rows[0]) throw new HttpError(404, 'Product not found');
    const [moves] = await pool.query(
      'SELECT * FROM stock_movements WHERE product_id = ? ORDER BY created_at DESC, id DESC LIMIT 20',
      [req.params.id]
    );
    res.json({ ...rows[0], movements: moves });
  })
);

const rules = {
  name: { required: true, type: 'string', minLen: 2, maxLen: 150 },
  sku: { required: true, type: 'string', minLen: 2, maxLen: 50 },
  price: { required: true, type: 'number', min: 0 },
  cost: { type: 'number', min: 0 },
  stock: { type: 'int', min: 0 },
  low_stock_threshold: { type: 'int', min: 0 },
  category_id: { type: 'int', min: 1 },
};

router.post(
  '/',
  requireRole('admin'),
  validate(rules),
  wrap(async (req, res) => {
    const b = req.body;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [r] = await conn.query(
        `INSERT INTO products (name, sku, category_id, price, cost, stock, low_stock_threshold)
         VALUES (?,?,?,?,?,?,?)`,
        [b.name.trim(), b.sku.trim(), b.category_id || null, b.price, b.cost || 0, b.stock || 0, b.low_stock_threshold ?? 5]
      );
      if (b.stock > 0) {
        await conn.query(
          'INSERT INTO stock_movements (product_id, change_qty, reason, user_id) VALUES (?,?,?,?)',
          [r.insertId, b.stock, 'initial', req.user.id]
        );
      }
      await conn.commit();
      res.status(201).json({ id: r.insertId });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  })
);

router.put(
  '/:id',
  requireRole('admin'),
  validate({ ...rules, stock: { type: 'int', min: 0 } }),
  wrap(async (req, res) => {
    const b = req.body;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [[cur]] = await conn.query('SELECT stock FROM products WHERE id = ? FOR UPDATE', [req.params.id]);
      if (!cur) throw new HttpError(404, 'Product not found');
      const newStock = b.stock === undefined || b.stock === '' ? cur.stock : Number(b.stock);
      await conn.query(
        `UPDATE products SET name=?, sku=?, category_id=?, price=?, cost=?, stock=?, low_stock_threshold=? WHERE id=?`,
        [b.name.trim(), b.sku.trim(), b.category_id || null, b.price, b.cost || 0, newStock, b.low_stock_threshold ?? 5, req.params.id]
      );
      if (newStock !== cur.stock) {
        await conn.query(
          'INSERT INTO stock_movements (product_id, change_qty, reason, user_id) VALUES (?,?,?,?)',
          [req.params.id, newStock - cur.stock, 'adjustment', req.user.id]
        );
      }
      await conn.commit();
      res.json({ ok: true });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  })
);

router.post(
  '/:id/restock',
  requireRole('admin'),
  validate({ quantity: { required: true, type: 'int', min: 1 } }),
  wrap(async (req, res) => {
    const qty = Number(req.body.quantity);
    const [r] = await pool.query('UPDATE products SET stock = stock + ? WHERE id = ?', [qty, req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'Product not found');
    await pool.query('INSERT INTO stock_movements (product_id, change_qty, reason, user_id) VALUES (?,?,?,?)', [
      req.params.id,
      qty,
      'restock',
      req.user.id,
    ]);
    const [[p]] = await pool.query('SELECT id, stock FROM products WHERE id = ?', [req.params.id]);
    res.json(p);
  })
);

router.delete(
  '/:id',
  requireRole('admin'),
  wrap(async (req, res) => {
    const [r] = await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'Product not found');
    res.json({ ok: true });
  })
);

export default router;
