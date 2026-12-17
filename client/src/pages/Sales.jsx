import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, fmtDateTime, money } from '../api';
import { Empty, ErrorBox, Field, Modal, Pagination, TableSkeleton, useAsync } from '../ui';

function SaleDetail({ id, onClose }) {
  const { data, loading, error } = useAsync(() => (id ? api(`/sales/${id}`) : Promise.resolve(null)), [id]);
  return (
    <Modal open={!!id} onClose={onClose} title={`Sale #${id ?? ''}`} footer={<button className="btn btn-ghost" onClick={onClose}>Close</button>}>
      {loading ? <TableSkeleton rows={3} /> : error ? <ErrorBox message={error} /> : data && (
        <>
          <div className="row between small muted" style={{ marginBottom: 12 }}>
            <span>{fmtDateTime(data.created_at)}</span><span>Sold by {data.sold_by}</span>
          </div>
          <p style={{ marginBottom: 10 }}>Customer: <b>{data.customer_name || 'Walk-in'}</b></p>
          {data.items.map((i) => (
            <div className="list-row" key={i.id}>
              <div><div className="cell-strong">{i.name}</div><div className="small muted">{i.quantity} × {money(i.unit_price)}</div></div>
              <b>{money(i.quantity * i.unit_price)}</b>
            </div>
          ))}
          <div className="total-row" style={{ marginBottom: 0 }}><span>Total</span><span>{money(data.total)}</span></div>
        </>
      )}
    </Modal>
  );
}

export default function Sales() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const { data, loading, error, reload } = useAsync(() => api('/sales', { params: { from, to, page, limit: 10 } }), [from, to, page]);
  const set = (fn) => (e) => { fn(e.target.value); setPage(1); };

  return (
    <>
      <div className="page-head"><div><h1>Sales history</h1><p>Every sale you've recorded. Click a row for the full receipt.</p></div></div>
      <div className="card">
        <div className="row" style={{ marginBottom: 18, alignItems: 'flex-end' }}>
          <Field label="From"><input type="date" className="input" value={from} onChange={set(setFrom)} /></Field>
          <Field label="To"><input type="date" className="input" value={to} min={from} onChange={set(setTo)} /></Field>
          {(from || to) && <button className="btn btn-ghost" onClick={() => { setFrom(''); setTo(''); setPage(1); }}>Clear dates</button>}
        </div>
        {loading && !data ? <TableSkeleton /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? (
          <Empty emoji="🧾" title="No sales found" text={from || to ? 'No sales in that date range.' : 'Sales you record will show up here.'} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>#</th><th>Customer</th><th>Items</th><th>Sold by</th><th>Date</th><th className="right">Total</th></tr></thead>
              <tbody>
                {data.items.map((s, i) => (
                  <motion.tr key={s.id} className="clickable" onClick={() => setOpen(s.id)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <td className="cell-strong">#{s.id}</td><td>{s.customer_name || 'Walk-in'}</td><td>{s.items}</td><td>{s.sold_by}</td><td>{fmtDateTime(s.created_at)}</td><td className="right cell-strong">{money(s.total)}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
      </div>
      <SaleDetail id={open} onClose={() => setOpen(null)} />
    </>
  );
}
