import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, wrap } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function range(q) {
  const where = [];
  const params = [];
  if (q.from) {
    where.push('s.created_at >= ?');
    params.push(`${q.from} 00:00:00`);
  }
  if (q.to) {
    where.push('s.created_at <= ?');
    params.push(`${q.to} 23:59:59`);
  }
  return { w: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

// Sales summary: totals + per-day series + top products (date filterable)
router.get(
  '/summary',
  wrap(async (req, res) => {
    const { w, params } = range(req.query);
    const [[totals]] = await pool.query(
      `SELECT COUNT(*) AS sales_count, COALESCE(SUM(total),0) AS revenue, COALESCE(AVG(total),0) AS avg_sale,
              COALESCE(MIN(total),0) AS min_sale, COALESCE(MAX(total),0) AS max_sale
       FROM sales s ${w}`,
      params
    );
    const [daily] = await pool.query(
      `SELECT DATE(s.created_at) AS day, COUNT(*) AS sales, SUM(s.total) AS revenue
       FROM sales s ${w} GROUP BY DATE(s.created_at) ORDER BY day`,
      params
    );
    const [top] = await pool.query(
      `SELECT p.id, p.name, SUM(si.quantity) AS units, SUM(si.quantity * si.unit_price) AS revenue
       FROM sale_items si JOIN sales s ON s.id = si.sale_id JOIN products p ON p.id = si.product_id
       ${w} GROUP BY p.id, p.name ORDER BY units DESC LIMIT 5`,
      params
    );
    res.json({ totals, daily: daily.map((d) => ({ ...d, day: new Date(d.day).toLocaleDateString('en-CA') })), top });
  })
);

// Dashboard cards
router.get(
  '/dashboard',
  wrap(async (_req, res) => {
    const [[inv]] = await pool.query(
      `SELECT COUNT(*) AS products, COALESCE(SUM(stock),0) AS units,
              COALESCE(SUM(stock * cost),0) AS stock_value,
              COALESCE(SUM(stock <= low_stock_threshold),0) AS low_count
       FROM products`
    );
    const [[today]] = await pool.query(
      `SELECT COUNT(*) AS sales_count, COALESCE(SUM(total),0) AS revenue FROM sales WHERE DATE(created_at) = CURDATE()`
    );
    const [[month]] = await pool.query(
      `SELECT COUNT(*) AS sales_count, COALESCE(SUM(total),0) AS revenue FROM sales
       WHERE YEAR(created_at) = YEAR(CURDATE()) AND MONTH(created_at) = MONTH(CURDATE())`
    );
    const [low] = await pool.query(
      `SELECT id, name, sku, stock, low_stock_threshold FROM products
       WHERE stock <= low_stock_threshold ORDER BY stock ASC LIMIT 8`
    );
    const [recent] = await pool.query(
      `SELECT s.id, s.customer_name, s.total, s.created_at, u.name AS sold_by
       FROM sales s JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC, s.id DESC LIMIT 5`
    );
    res.json({
      inventory: { ...inv, low_count: Number(inv.low_count) },
      today,
      month,
      low_stock: low,
      recent_sales: recent,
    });
  })
);

export default router;
