import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { requireAuth, requireRole, wrap, HttpError } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const sign = (u) =>
  jwt.sign({ id: u.id, name: u.name, email: u.email, role: u.role }, process.env.JWT_SECRET, { expiresIn: '8h' });

// First account created becomes admin; everyone after is staff.
router.post(
  '/register',
  validate({
    name: { required: true, type: 'string', minLen: 2, maxLen: 100 },
    email: { required: true, type: 'email', maxLen: 150 },
    password: { required: true, type: 'string', minLen: 6, maxLen: 100 },
  }),
  wrap(async (req, res) => {
    const { name, email, password } = req.body;
    const [[{ c }]] = await pool.query('SELECT COUNT(*) AS c FROM users');
    const role = c === 0 ? 'admin' : 'staff';
    const hash = await bcrypt.hash(password, 10);
    const [r] = await pool.query('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)', [
      name.trim(),
      email.toLowerCase(),
      hash,
      role,
    ]);
    const user = { id: r.insertId, name: name.trim(), email: email.toLowerCase(), role };
    res.status(201).json({ token: sign(user), user });
  })
);

router.post(
  '/login',
  validate({ email: { required: true, type: 'email' }, password: { required: true, type: 'string' } }),
  wrap(async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [req.body.email.toLowerCase()]);
    const u = rows[0];
    if (!u || !(await bcrypt.compare(req.body.password, u.password_hash))) {
      throw new HttpError(401, 'Incorrect email or password');
    }
    const user = { id: u.id, name: u.name, email: u.email, role: u.role };
    res.json({ token: sign(user), user });
  })
);

router.get('/me', requireAuth, (req, res) => {
  const { id, name, email, role } = req.user;
  res.json({ user: { id, name, email, role } });
});

// Admin: list users and change roles
router.get(
  '/users',
  requireAuth,
  requireRole('admin'),
  wrap(async (_req, res) => {
    const [rows] = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY id');
    res.json(rows);
  })
);

router.patch(
  '/users/:id/role',
  requireAuth,
  requireRole('admin'),
  validate({ role: { required: true, oneOf: ['admin', 'staff'] } }),
  wrap(async (req, res) => {
    if (Number(req.params.id) === req.user.id) throw new HttpError(400, 'You cannot change your own role');
    const [r] = await pool.query('UPDATE users SET role = ? WHERE id = ?', [req.body.role, req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, 'User not found');
    res.json({ ok: true });
  })
);

export default router;
