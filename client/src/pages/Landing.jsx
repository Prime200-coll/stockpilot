import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Icon, fadeUp, stagger } from '../ui';
import { useAuth } from '../auth';

const features = [
  { icon: 'box', title: 'Product & stock tracking', text: 'Keep every product, SKU, price and quantity in one searchable place with category filters.' },
  { icon: 'bolt', title: 'Fast point-of-sale', text: 'Ring up multi-item sales in seconds. Stock is deducted automatically and safely every time.' },
  { icon: 'alert', title: 'Low-stock alerts', text: 'Set a threshold per product and see what needs restocking before you run out.' },
  { icon: 'chart', title: 'Sales summaries', text: 'Filter by date to see revenue, average sale, daily trends and your best sellers.' },
  { icon: 'shield', title: 'Roles & security', text: 'Admins manage everything; staff can sell. Passwords are hashed and every route is protected.' },
  { icon: 'receipt', title: 'Full audit trail', text: 'Every restock, adjustment and sale is recorded as a stock movement you can review.' },
];

const steps = [
  ['01', 'Add your products', 'Create categories, then add products with prices, cost and opening stock.'],
  ['02', 'Sell with confidence', 'Use the New sale screen. Overselling is blocked automatically.'],
  ['03', 'Review & restock', 'Check reports and the low-stock list, then restock in one click.'],
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <>
      <section className="hero">
        <motion.div variants={stagger(0.12)} initial="hidden" animate="show">
          <motion.span variants={fadeUp} className="badge">● Inventory &amp; Sales Management</motion.span>
          <motion.h1 variants={fadeUp} style={{ marginTop: 16 }}>
            Know what you have. <em>Sell</em> what you stock.
          </motion.h1>
          <motion.p variants={fadeUp} className="lead">
            StockPilot helps small businesses track products, record sales and watch stock levels in real time — all from one clean dashboard.
          </motion.p>
          <motion.div variants={fadeUp} className="cta">
            <Link to={user ? '/app' : '/register'} className="btn btn-primary btn-lg">
              {user ? 'Go to dashboard' : 'Start for free'} <Icon name="arrow" />
            </Link>
            <a href="#features" className="btn btn-ghost btn-lg" onClick={(e) => { e.preventDefault(); document.querySelector('#features')?.scrollIntoView({ behavior: 'smooth' }); }}>
              See features
            </a>
          </motion.div>
        </motion.div>

        <div className="hero-art" aria-hidden="true">
          <motion.div className="float-card" style={{ left: '4%', top: '6%', width: 230 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: [0, -10, 0] }} transition={{ opacity: { duration: 0.6 }, y: { repeat: Infinity, duration: 5, ease: 'easeInOut' } }}>
            <div className="muted small">Today's revenue</div>
            <div className="num">₦184,500</div>
            <div className="hbar" style={{ marginTop: 10 }}><motion.div initial={{ width: 0 }} animate={{ width: '72%' }} transition={{ duration: 1.4, delay: 0.4 }} /></div>
          </motion.div>
          <motion.div className="float-card" style={{ right: '2%', top: '30%', width: 220 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: [0, 12, 0] }} transition={{ opacity: { duration: 0.6, delay: 0.2 }, y: { repeat: Infinity, duration: 6, ease: 'easeInOut' } }}>
            <div className="row" style={{ gap: 8 }}><span className="badge warn">Low stock</span></div>
            <div style={{ fontWeight: 700, marginTop: 8 }}>USB-C Cable</div>
            <div className="muted small">3 units left · reorder soon</div>
          </motion.div>
          <motion.div className="float-card" style={{ left: '14%', bottom: '2%', width: 250 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: [0, -8, 0] }} transition={{ opacity: { duration: 0.6, delay: 0.4 }, y: { repeat: Infinity, duration: 7, ease: 'easeInOut' } }}>
            <div className="row between"><strong>Sale #1042</strong><span className="badge ok">Completed</span></div>
            <div className="muted small" style={{ marginTop: 6 }}>3 items · Stock updated automatically</div>
          </motion.div>
        </div>
      </section>

      <section id="features" className="section">
        <h2>Everything you need to run stock &amp; sales</h2>
        <p className="sub">Simple tools that work together, with no spreadsheets and no guesswork.</p>
        <motion.div className="grid grid-3 mt" variants={stagger(0.08)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
          {features.map((f) => (
            <motion.div key={f.title} variants={fadeUp} className="card feature">
              <span className="ico"><Icon name={f.icon} size={22} /></span>
              <h3>{f.title}</h3>
              <p className="muted">{f.text}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <div className="band" id="how">
        <section className="section">
          <h2>How it works</h2>
          <p className="sub">Up and running in minutes.</p>
          <motion.div className="grid grid-3 mt" variants={stagger(0.12)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
            {steps.map(([n, t, d]) => (
              <motion.div key={n} variants={fadeUp}>
                <div className="step-n">{n}</div>
                <h3 style={{ margin: '6px 0' }}>{t}</h3>
                <p style={{ color: '#a8b0c7' }}>{d}</p>
              </motion.div>
            ))}
          </motion.div>
        </section>
      </div>

      <section className="section center">
        <motion.div initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="card" style={{ padding: '44px 24px' }}>
          <h2>Ready to take control of your stock?</h2>
          <p className="sub" style={{ margin: '10px auto 24px' }}>Create your free account — the first account becomes the administrator.</p>
          <Link to="/register" className="btn btn-primary btn-lg">Create account</Link>
        </motion.div>
      </section>
    </>
  );
}
