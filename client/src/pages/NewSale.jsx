import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { api, money } from '../api';
import { Empty, ErrorBox, Field, Icon, Skeleton, useAsync, useDebounce, useToast } from '../ui';

export default function NewSale() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 250);
  const [cart, setCart] = useState([]); // {product, qty}
  const [customer, setCustomer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const { data, loading, error: loadErr, reload } = useAsync(() => api('/products', { params: { q: dq, limit: 60 } }), [dq]);

  const inCart = (id) => cart.find((l) => l.product.id === id)?.qty || 0;
  const add = (p) => {
    if (inCart(p.id) >= p.stock) return toast(`Only ${p.stock} of ${p.name} in stock`, 'error');
    setCart((c) => (c.some((l) => l.product.id === p.id) ? c.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l)) : [...c, { product: p, qty: 1 }]));
  };
  const change = (id, d) =>
    setCart((c) => c.flatMap((l) => {
      if (l.product.id !== id) return [l];
      const qty = l.qty + d;
      if (qty <= 0) return [];
      if (qty > l.product.stock) { toast(`Only ${l.product.stock} in stock`, 'error'); return [l]; }
      return [{ ...l, qty }];
    }));
  const total = cart.reduce((s, l) => s + l.product.price * l.qty, 0);
  const count = cart.reduce((s, l) => s + l.qty, 0);

  const checkout = async () => {
    setError('');
    setBusy(true);
    try {
      const r = await api('/sales', { method: 'POST', body: { customer_name: customer || undefined, items: cart.map((l) => ({ product_id: l.product.id, quantity: l.qty })) } });
      setDone({ id: r.id, total: r.total });
      setCart([]);
      setCustomer('');
      reload();
    } catch (e) {
      setError(e.message);
      reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head"><div><h1>New sale</h1><p>Tap products to add them to the sale.</p></div></div>
      <div className="pos">
        <div className="card">
          <div className="search-wrap" style={{ marginBottom: 16 }}><Icon name="search" size={16} /><input className="input" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {loadErr ? <ErrorBox message={loadErr} onRetry={reload} /> : loading && !data ? (
            <div className="grid grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))' }}>{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} h={92} />)}</div>
          ) : data.items.length === 0 ? <Empty emoji="🔍" title="No matching products" /> : (
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))' }}>
              {data.items.map((p, i) => (
                <motion.button key={p.id} className="pos-item" disabled={p.stock === 0} onClick={() => add(p)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }} whileTap={{ scale: 0.95 }}>
                  <span className="cell-strong" style={{ fontSize: '.92rem' }}>{p.name}</span>
                  <span style={{ color: 'var(--accent-dark)', fontWeight: 700 }}>{money(p.price)}</span>
                  <span className={`small ${p.stock <= p.low_stock_threshold ? '' : 'muted'}`} style={p.stock <= p.low_stock_threshold ? { color: 'var(--warn)', fontWeight: 600 } : undefined}>{p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}</span>
                </motion.button>
              ))}
            </div>
          )}
        </div>

        <div className="card cart">
          <div className="card-head"><h3>Current sale</h3><span className="badge">{count} item{count === 1 ? '' : 's'}</span></div>
          <AnimatePresence mode="wait">
            {done ? (
              <motion.div key="done" className="center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ padding: '18px 0' }}>
                <motion.div className="success-ring" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}><Icon name="check" size={40} stroke={3} /></motion.div>
                <h3>Sale #{done.id} complete</h3>
                <p className="muted" style={{ margin: '6px 0 18px' }}>{money(done.total)} · stock updated</p>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <button className="btn btn-primary" onClick={() => setDone(null)}>New sale</button>
                  <Link to="/app/sales" className="btn btn-ghost">View sales</Link>
                </div>
              </motion.div>
            ) : (
              <motion.div key="cart" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {cart.length === 0 ? <Empty emoji="🛒" title="Cart is empty" text="Pick a product from the left." /> : (
                  <AnimatePresence initial={false}>
                    {cart.map((l) => (
                      <motion.div key={l.product.id} className="cart-line" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0, x: 40 }}>
                        <div><div className="cell-strong">{l.product.name}</div><div className="small muted">{money(l.product.price)} each</div></div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="qty"><button onClick={() => change(l.product.id, -1)} aria-label="Less"><Icon name="minus" size={14} /></button><span>{l.qty}</span><button onClick={() => change(l.product.id, 1)} aria-label="More"><Icon name="plus" size={14} /></button></div>
                          <div className="small cell-strong" style={{ marginTop: 4 }}>{money(l.product.price * l.qty)}</div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
                <div className="total-row"><span>Total</span><motion.span key={total} initial={{ scale: 1.15 }} animate={{ scale: 1 }}>{money(total)}</motion.span></div>
                <Field label="Customer name (optional)"><input className="input" value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Walk-in" /></Field>
                {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}
                <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 14 }} disabled={!cart.length || busy} onClick={checkout}>{busy ? <span className="spinner" /> : `Complete sale · ${money(total)}`}</button>
                {cart.length > 0 && <button className="btn btn-ghost btn-block btn-sm" style={{ marginTop: 8 }} onClick={() => setCart([])}>Clear cart</button>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
