import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    roleId: 2,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.getUsers();
      setUsers(res.users || []);
      setRoles(res.roles || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await adminService.createUser(form);
      setFeedback(res.message);
      setModalOpen(false);
      setForm({ fullName: '', email: '', phone: '', password: '', roleId: 2 });
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRoleChange = async (userId, roleId) => {
    try {
      await adminService.updateUser(userId, { roleId: Number(roleId) });
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleActive = async (user) => {
    try {
      await adminService.updateUser(user.id, { isActive: !user.is_active });
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-resort-darkgreen">User & Role Management</h1>
          <p className="text-sm text-resort-muted">Create administrator and staff accounts, assign roles, and control access</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          <UserPlus className="h-4 w-4" /> Create Staff / Admin
        </button>
      </div>

      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">{feedback}</div>}
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <Loader label="Loading accounts..." />
      ) : (
        <div className="card-resort overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Phone</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-resort-sand/60">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-resort-darkgreen">{u.full_name}</p>
                      <p className="text-xs text-resort-muted">{u.email}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs">{u.phone || '—'}</td>
                    <td className="px-6 py-3.5">
                      <select
                        value={u.role_id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="rounded-lg border border-resort-sand bg-white px-2.5 py-1 text-xs font-semibold text-resort-darkgreen"
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Staff / Admin Account" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Full Name *</label>
            <input type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-resort" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Email *</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-resort" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Phone</label>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-resort" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Role *</label>
            <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: Number(e.target.value) })} className="input-resort">
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Initial Password *</label>
            <input type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-resort" required />
          </div>
          <button type="submit" className="btn-primary w-full">Create Account</button>
        </form>
      </Modal>
    </div>
  );
}
