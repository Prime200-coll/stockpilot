import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, money } from '../api';
import { CountUp, Empty, ErrorBox, Field, Skeleton, fadeUp, stagger, useAsync } from '../ui';
import { BarChart } from './Dashboard';

const iso = (d) => d.toLocaleDateString('en-CA');
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };

export default function Reports() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(iso(new Date()));
  const { data, loading, error, reload } = useAsync(() => api('/reports/summary', { params: { from, to } }), [from, to]);
  const presets = [['7 days', 6], ['30 days', 29], ['90 days', 89]];
  const maxUnits = data ? Math.max(1, ...data.top.map((t) => Number(t.units))) : 1;

  return (
    <>
      <div className="page-head"><div><h1>Reports</h1><p>Sales performance for any date range.</p></div></div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Field label="From"><input type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
          <div className="row" style={{ gap: 8 }}>
            {presets.map(([l, n]) => <button key={l} className="chip" onClick={() => { setFrom(daysAgo(n)); setTo(iso(new Date())); }}>Last {l}</button>)}
          </div>
        </div>
      </div>

      {error ? <ErrorBox message={error} onRetry={reload} /> : (
        <>
          <motion.div className="grid grid-4" variants={stagger(0.07)} initial="hidden" animate="show" key={from + to}>
            {loading && !data ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} h={100} style={{ borderRadius: 18 }} />) : [
              ['Revenue', data.totals.revenue, money],
              ['Sales made', data.totals.sales_count],
              ['Average sale', data.totals.avg_sale, money],
              ['Biggest sale', data.totals.max_sale, money],
            ].map(([label, value, fmt]) => (
              <motion.div variants={fadeUp} className="card stat" key={label}>
                <span className="stat-label">{label}</span>
                <span className="stat-value"><CountUp value={value} format={fmt} /></span>
              </motion.div>
            ))}
          </motion.div>

          <div className="grid mt" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)' }}>
            <div className="card">
              <div className="card-head"><h3>Daily revenue</h3></div>
              {loading && !data ? <Skeleton h={190} /> : data.daily.length === 0 ? <Empty emoji="📉" title="No sales in this period" /> : <BarChart data={data.daily} />}
            </div>
            <div className="card">
              <div className="card-head"><h3>Top products</h3></div>
              {loading && !data ? <Skeleton h={190} /> : data.top.length === 0 ? <Empty emoji="🏆" title="No data yet" /> : data.top.map((t, i) => (
                <div key={t.id} style={{ marginBottom: 16 }}>
                  <div className="row between"><span className="cell-strong">{i + 1}. {t.name}</span><span className="small muted">{t.units} units</span></div>
                  <div className="hbar" style={{ margin: '6px 0 2px' }}><motion.div initial={{ width: 0 }} animate={{ width: `${(t.units / maxUnits) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.08 }} /></div>
                  <span className="small muted">{money(t.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
