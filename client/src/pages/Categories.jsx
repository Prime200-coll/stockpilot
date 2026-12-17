import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../api';
import { useAuth } from '../auth';
import { Confirm, Empty, ErrorBox, Field, Icon, Modal, Skeleton, fadeUp, stagger, useAsync, useToast } from '../ui';

export default function Categories() {
  const { user } = useAuth();
  const admin = user.role === 'admin';
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api('/categories'));
  const [edit, setEdit] = useState(undefined); // undefined closed, null new, obj edit
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);

  const open = (c) => { setEdit(c); setName(c?.name || ''); setErr(''); };
  const save = async () => {
    if (name.trim().length < 2) return setErr('Name must be at least 2 characters');
    setBusy(true);
    try {
      if (edit) await api(`/categories/${edit.id}`, { method: 'PUT', body: { name } });
      else await api('/categories', { method: 'POST', body: { name } });
      toast(edit ? 'Category renamed' : 'Category added');
      setEdit(undefined);
      reload();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api(`/categories/${del.id}`, { method: 'DELETE' });
      toast('Category deleted');
      reload();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); setDel(null); }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Categories</h1><p>Group products so they're easy to find.</p></div>
        {admin && <button className="btn btn-primary" onClick={() => open(null)}><Icon name="plus" /> Add category</button>}
      </div>

      {error ? <ErrorBox message={error} onRetry={reload} /> : loading ? (
        <div className="grid grid-auto">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} h={110} style={{ borderRadius: 18 }} />)}</div>
      ) : data.length === 0 ? (
        <div className="card"><Empty emoji="🏷️" title="No categories yet" text="Create a category to organise your products." action={admin && <button className="btn btn-primary" onClick={() => open(null)}>Add category</button>} /></div>
      ) : (
        <motion.div className="grid grid-auto" variants={stagger(0.06)} initial="hidden" animate="show">
          <AnimatePresence>
            {data.map((c) => (
              <motion.div key={c.id} layout variants={fadeUp} exit={{ opacity: 0, scale: 0.9 }} className="card" whileHover={{ y: -4 }}>
                <div className="row between">
                  <span className="stat-icon" style={{ position: 'static' }}><Icon name="tag" /></span>
                  {admin && (
                    <div className="row" style={{ gap: 6 }}>
                      <button className="icon-btn" onClick={() => open(c)} aria-label="Rename"><Icon name="edit" size={15} /></button>
                      <button className="icon-btn" onClick={() => setDel(c)} aria-label="Delete"><Icon name="trash" size={15} /></button>
                    </div>
                  )}
                </div>
                <h3 style={{ marginTop: 14 }}>{c.name}</h3>
                <p className="muted small">{c.product_count} product{c.product_count === 1 ? '' : 's'}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <Modal open={edit !== undefined} onClose={() => setEdit(undefined)} title={edit ? 'Rename category' : 'New category'}
        footer={<><button className="btn btn-ghost" onClick={() => setEdit(undefined)}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}>
        <Field label="Category name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} autoFocus /></Field>
        {err && <div className="form-error" style={{ marginTop: 14 }}>{err}</div>}
      </Modal>
      <Confirm open={!!del} title="Delete category?" message={`"${del?.name}" will be deleted. Its products will become uncategorised.`} onClose={() => setDel(null)} onConfirm={remove} busy={busy} />
    </>
  );
}
