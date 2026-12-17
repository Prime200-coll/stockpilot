import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api, fmtDateTime, money } from '../api';
import { useAuth } from '../auth';
import { CountUp, Empty, ErrorBox, Icon, Skeleton, fadeUp, stagger, useAsync } from '../ui';

const iso = (d) => d.toLocaleDateString('en-CA');

export function BarChart({ data, valueKey = 'revenue', labelKey = 'day' }) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey])));
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div className="bar-col" key={d[labelKey]} title={`${d[labelKey]}: ${money(d[valueKey])}`}>
          <motion.div className="bar" initial={{ height: 0 }} animate={{ height: `${(Number(d[valueKey]) / max) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
          <span className="bar-label">{String(d[labelKey]).slice(5)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const from = new Date();
  from.setDate(from.getDate() - 13);
  const { data, loading, error, reload } = useAsync(async () => {
    const [dash, sum] = await Promise.all([api('/reports/dashboard'), api('/reports/summary', { params: { from: iso(from) } })]);
    return { dash, sum };
  });

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const d = data?.dash;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const cards = d && [
    { label: "Today's revenue", value: d.today.revenue, fmt: money, icon: 'money', sub: `${d.today.sales_count} sales today` },
    { label: 'This month', value: d.month.revenue, fmt: money, icon: 'trend', sub: `${d.month.sales_count} sales` },
    { label: 'Products', value: d.inventory.products, icon: 'box', sub: `${d.inventory.units.toLocaleString()} units in stock` },
    { label: 'Stock value (cost)', value: d.inventory.stock_value, fmt: money, icon: 'tag', sub: `${d.inventory.low_count} low on stock` },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{greet}, {user.name.split(' ')[0]} 👋</h1>
          <p>Here's what's happening with your business.</p>
        </div>
        <Link to="/app/sell" className="btn btn-primary"><Icon name="plus" /> New sale</Link>
      </div>

      <motion.div className="grid grid-4" variants={stagger(0.08)} initial="hidden" animate="show" key={loading ? 'l' : 'd'}>
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} h={110} style={{ borderRadius: 18 }} />)
          : cards.map((c) => (
              <motion.div key={c.label} variants={fadeUp} className="card stat" whileHover={{ y: -4 }}>
                <span className="stat-icon"><Icon name={c.icon} /></span>
                <span className="stat-label">{c.label}</span>
                <span className="stat-value"><CountUp value={c.value} format={c.fmt} /></span>
                <span className="small muted">{c.sub}</span>
              </motion.div>
            ))}
      </motion.div>

      <div className="grid grid-2 mt" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)' }}>
        <div className="card">
          <div className="card-head"><h3>Revenue — last 14 days</h3><Link to="/app/reports" className="btn btn-soft btn-sm">Full report</Link></div>
          {loading ? <Skeleton h={190} /> : data.sum.daily.length ? <BarChart data={data.sum.daily} /> : <Empty emoji="📉" title="No sales yet" text="Record your first sale to see the chart." />}
        </div>
        <div className="card">
          <div className="card-head"><h3>Low stock</h3><span className="badge warn">{d ? d.inventory.low_count : '…'}</span></div>
          {loading ? <Skeleton h={190} /> : d.low_stock.length ? (
            <motion.div variants={stagger(0.05)} initial="hidden" animate="show">
              {d.low_stock.map((p) => (
                <motion.div variants={fadeUp} className="list-row" key={p.id}>
                  <div><div className="cell-strong">{p.name}</div><div className="small muted">{p.sku}</div></div>
                  <span className={`badge ${p.stock === 0 ? 'bad' : 'warn'}`}>{p.stock} left</span>
                </motion.div>
              ))}
            </motion.div>
          ) : <Empty emoji="✅" title="All stocked up" text="Nothing is running low." />}
        </div>
      </div>

      <div className="card mt">
        <div className="card-head"><h3>Recent sales</h3><Link to="/app/sales" className="btn btn-soft btn-sm">View all</Link></div>
        {loading ? <Skeleton h={120} /> : d.recent_sales.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>#</th><th>Customer</th><th>Sold by</th><th>When</th><th className="right">Total</th></tr></thead>
              <tbody>
                {d.recent_sales.map((s) => (
                  <tr key={s.id}><td className="cell-strong">#{s.id}</td><td>{s.customer_name || 'Walk-in'}</td><td>{s.sold_by}</td><td>{fmtDateTime(s.created_at)}</td><td className="right cell-strong">{money(s.total)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty emoji="🧾" title="No sales yet" />}
      </div>
    </>
  );
}
