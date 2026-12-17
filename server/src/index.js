import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db.js';
import { errorHandler } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import productRoutes from './routes/products.js';
import saleRoutes from './routes/sales.js';
import reportRoutes from './routes/reports.js';

dotenv.config();

export const app = express();

const origins = (process.env.CLIENT_ORIGIN || '*').split(',').map((s) => s.trim());
app.use(cors({ origin: origins.includes('*') ? true : origins }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'inventory-sales' }));
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/reports', reportRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found' }));
app.use(errorHandler);

const port = process.env.PORT || 5001;
initDb()
  .then(() => app.listen(port, () => console.log(`Inventory API running on port ${port}`)))
  .catch((e) => {
    console.error('Failed to initialise database:', e.message);
    process.exit(1);
  });
