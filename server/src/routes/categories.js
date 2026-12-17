import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole, wrap, HttpError } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  wrap(async (_req, res) => {
    const [rows] = await pool.query(
      `SELECT c.id, c.name, COUNT(p.id) AS product_count
       FROM categories c LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id, c.name ORDER BY c.name`
    );
    res.json(rows);
  })
);

const rules = { name: { required: true, type: 'string', minLen: 2, maxLen: 100 } };

router.post(
  '/',
  requireRole('admin'),
  validate(rules),
  wrap(async (req, res) => {
    const [r] = await pool.query('INSERT INTO categories (name) VALUES (?)', [req.body.name.trim()]);
    res.status(201).json({ id: r.insertId, name: req.body.name.trim(), product_count: 0 });
  })
);

router.put(
  '/:id',
  requireRole('admin'),
  validate(rules),
  wrap(async (req, res) => {
    const [r] = await pool.query('UPDATE categories SET name = ? WHERE id = ?', [req.body.name.trim(), req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'Category not found');
    res.json({ id: Number(req.params.id), name: req.body.name.trim() });
  })
);

router.delete(
  '/:id',
  requireRole('admin'),
  wrap(async (req, res) => {
    const [r] = await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'Category not found');
    res.json({ ok: true });
  })
);

export default router;
