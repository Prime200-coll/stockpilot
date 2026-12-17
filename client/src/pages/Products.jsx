import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api, money } from '../api';
import { useAuth } from '../auth';
import { Confirm, Empty, ErrorBox, Field, Icon, Modal, Pagination, TableSkeleton, useAsync, useDebounce, useToast } from '../ui';

const blank = { name: '', sku: '', category_id: '', price: '', cost: '', stock: '', low_stock_threshold: 5 };

function ProductForm({ open, onClose, product, categories, onSaved }) {
  const toast = useToast();
  const editing = !!product;
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastId, setLastId] = useState(null);

  // reset form whenever the modal opens for a different product
  const key = open ? (product?.id ?? 'new') : null;
  if (key !== lastId) {
    setLastId(key);
    if (open) {
      setForm(product ? { ...blank, ...product, category_id: product.category_id || '' } : blank);
      setError('');
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async () => {
    setError('');
    if (form.name.trim().length < 2) return setError('Product name is required');
    if (form.sku.trim().length < 2) return setError('SKU is required');
    if (form.price === '' || Number(form.price) < 0) return setError('Enter a valid price');
    setBusy(true);
    try {
      const body = {
        name: form.name, sku: form.sku, price: Number(form.price), cost: Number(form.cost || 0),
        stock: form.stock === '' ? 0 : Number(form.stock), low_stock_threshold: Number(form.low_stock_threshold || 0),
        category_id: form.category_id ? Number(form.category_id) : undefined,
      };
      if (editing) await api(`/products/${product.id}`, { method: 'PUT', body });
      else await api('/products', { method: 'POST', body });
      toast(editing ? 'Product updated' : 'Product added');
      onSaved();
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit product' : 'Add product'} wide
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button></>}>
      <div className="form-grid">
        <div className="full"><Field label="Product name"><input className="input" value={form.name} onChange={set('name')} autoFocus /></Field></div>
        <Field label="SKU / code"><input className="input" value={form.sku} onChange={set('sku')} /></Field>
        <Field label="Category">
          <select className="select" value={form.category_id} onChange={set('category_id')}>
            <option value="">Uncategorised</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Selling price (₦)"><input className="input" type="number" min="0" value={form.price} onChange={set('price')} /></Field>
        <Field label="Cost price (₦)"><input className="input" type="number" min="0" value={form.cost} onChange={set('cost')} /></Field>
        <Field label={editing ? 'Stock quantity' : 'Opening stock'}><input className="input" type="number" min="0" value={form.stock} onChange={set('stock')} /></Field>
        <Field label="Low-stock alert at"><input className="input" type="number" min="0" value={form.low_stock_threshold} onChange={set('low_stock_threshold')} /></Field>
      </div>
      {error && <div className="form-error" style={{ marginTop: 14 }}>{error}</div>}
    </Modal>
  );
}

function RestockModal({ product, onClose, onSaved }) {
  const toast = useToast();
  const [qty, setQty] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`/products/${product.id}/restock`, { method: 'POST', body: { quantity: Number(qty) } });
      toast(`Added ${qty} units to ${product.name}`);
      onSaved();
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={!!product} onClose={onClose} title={`Restock ${product?.name || ''}`}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={go} disabled={busy}>{busy ? 'Adding…' : 'Add stock'}</button></>}>
      <p className="muted" style={{ marginBottom: 14 }}>Current stock: <b>{product?.stock}</b></p>
      <Field label="Units to add"><input className="input" type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus /></Field>
      {error && <div className="form-error" style={{ marginTop: 14 }}>{error}</div>}
    </Modal>
  );
}

export default function Products() {
  const { user } = useAuth();
  const toast = useToast();
  const admin = user.role === 'admin';
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [sort, setSort] = useState('name');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  const [formFor, setFormFor] = useState(undefined); // undefined=closed, null=new, obj=edit
  const [restock, setRestock] = useState(null);
  const [del, setDel] = useState(null);
  const [delBusy, setDelBusy] = useState(false);

  const cats = useAsync(() => api('/categories'));
  const { data, loading, error, reload } = useAsync(
    () => api('/products', { params: { q: dq, category, lowStock: lowStock ? 'true' : '', sort, order, page, limit: 8 } }),
    [dq, category, lowStock, sort, order, page]
  );

  const doDelete = async () => {
    setDelBusy(true);
    try {
      await api(`/products/${del.id}`, { method: 'DELETE' });
      toast('Product deleted');
      setDel(null);
      reload();
    } catch (e) {
      toast(e.message, 'error');
      setDel(null);
    } finally {
      setDelBusy(false);
    }
  };

  const resetPage = (fn) => (v) => { setPage(1); fn(v); };

  return (
    <>
      <div className="page-head">
        <div><h1>Products</h1><p>{data ? `${data.total} product${data.total === 1 ? '' : 's'}` : 'Manage your catalogue and stock levels.'}</p></div>
        {admin && <button className="btn btn-primary" onClick={() => setFormFor(null)}><Icon name="plus" /> Add product</button>}
      </div>

      <div className="card">
        <div className="row" style={{ marginBottom: 18 }}>
          <div className="search-wrap"><Icon name="search" size={16} /><input className="input" placeholder="Search by name or SKU…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
          <select className="select" style={{ width: 180 }} value={category} onChange={(e) => resetPage(setCategory)(e.target.value)}>
            <option value="">All categories</option>
            {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="select" style={{ width: 170 }} value={`${sort}:${order}`} onChange={(e) => { const [s, o] = e.target.value.split(':'); setSort(s); setOrder(o); setPage(1); }}>
            <option value="name:asc">Name A–Z</option>
            <option value="name:desc">Name Z–A</option>
            <option value="price:asc">Price: low → high</option>
            <option value="price:desc">Price: high → low</option>
            <option value="stock:asc">Stock: low → high</option>
            <option value="newest:desc">Newest first</option>
          </select>
          <button className={`chip ${lowStock ? 'on' : ''}`} onClick={() => resetPage(setLowStock)(!lowStock)}>⚠ Low stock only</button>
        </div>

        {loading && !data ? <TableSkeleton /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? (
          <Empty emoji="📦" title="No products found" text={q || category || lowStock ? 'Try changing your search or filters.' : 'Add your first product to get started.'} action={admin && !q && <button className="btn btn-primary" onClick={() => setFormFor(null)}>Add product</button>} />
        ) : (
          <div className="table-wrap" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .2s' }}>
            <table className="table">
              <thead><tr><th>Product</th><th>Category</th><th className="right">Price</th><th className="right">Stock</th><th>Status</th>{admin && <th />}</tr></thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {data.items.map((p) => (
                    <motion.tr key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
                      <td><div className="cell-strong">{p.name}</div><div className="small muted">{p.sku}</div></td>
                      <td>{p.category_name || <span className="muted">—</span>}</td>
                      <td className="right">{money(p.price)}</td>
                      <td className="right cell-strong">{p.stock}</td>
                      <td>{p.stock === 0 ? <span className="badge bad">Out of stock</span> : p.is_low ? <span className="badge warn">Low</span> : <span className="badge ok">In stock</span>}</td>
                      {admin && (
                        <td>
                          <div className="actions">
                            <button className="icon-btn" title="Restock" onClick={() => setRestock(p)}><Icon name="plus" size={16} /></button>
                            <button className="icon-btn" title="Edit" onClick={() => setFormFor(p)}><Icon name="edit" size={16} /></button>
                            <button className="icon-btn" title="Delete" onClick={() => setDel(p)}><Icon name="trash" size={16} /></button>
                          </div>
                        </td>
                      )}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
      </div>

      <ProductForm open={formFor !== undefined} product={formFor || null} categories={cats.data || []} onClose={() => setFormFor(undefined)} onSaved={reload} />
      <RestockModal product={restock} onClose={() => setRestock(null)} onSaved={reload} />
      <Confirm open={!!del} title="Delete product?" message={`"${del?.name}" will be removed. Products that already appear in past sales can't be deleted.`} onClose={() => setDel(null)} onConfirm={doDelete} busy={delBusy} />
    </>
  );
}
