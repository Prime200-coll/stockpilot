import { motion } from 'framer-motion';
import { api, fmtDate } from '../api';
import { useAuth } from '../auth';
import { ErrorBox, TableSkeleton, useAsync, useToast } from '../ui';

export default function Users() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => api('/auth/users'));

  const setRole = async (u, role) => {
    try {
      await api(`/auth/users/${u.id}/role`, { method: 'PATCH', body: { role } });
      toast(`${u.name} is now ${role}`);
      reload();
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <div className="page-head"><div><h1>Team</h1><p>Admins manage everything. Staff can record sales and view stock.</p></div></div>
      <div className="card">
        {loading && !data ? <TableSkeleton rows={4} /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th></tr></thead>
              <tbody>
                {data.map((u, i) => (
                  <motion.tr key={u.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <td className="cell-strong">{u.name}{u.id === user.id && <span className="badge" style={{ marginLeft: 8 }}>You</span>}</td>
                    <td>{u.email}</td><td>{fmtDate(u.created_at)}</td>
                    <td>
                      <select className="select" style={{ width: 130 }} value={u.role} disabled={u.id === user.id} onChange={(e) => setRole(u, e.target.value)}>
                        <option value="admin">Admin</option><option value="staff">Staff</option>
                      </select>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
