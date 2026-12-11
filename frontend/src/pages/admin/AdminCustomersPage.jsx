import { useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminCustomersPage() {
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '$';

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.getCustomers(search ? { search } : {});
      setCustomers(res.customers || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openHistory = async (id) => {
    const res = await adminService.getCustomerDetails(id);
    setSelectedDetail(res);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">Customer Management</h1>
        <p className="text-sm text-resort-muted">Browse registered guests, contact details, and booking histories</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="card-resort p-4 flex gap-3 max-w-lg"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-resort-muted" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-resort pl-9"
          />
        </div>
        <button type="submit" className="btn-primary py-2.5">Search</button>
      </form>

      {loading ? (
        <Loader label="Loading customers..." />
      ) : (
        <div className="card-resort overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
                <tr>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Address</th>
                  <th className="px-6 py-3">Bookings</th>
                  <th className="px-6 py-3">Confirmed Spend</th>
                  <th className="px-6 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-resort-sand/60">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-resort-cream/50">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-resort-darkgreen">{c.full_name}</p>
                      <p className="text-xs text-resort-muted">{c.email}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs">{c.contact_number}</td>
                    <td className="px-6 py-3.5 text-xs text-resort-muted">{c.address || '—'}</td>
                    <td className="px-6 py-3.5 font-semibold">{c.total_reservations}</td>
                    <td className="px-6 py-3.5 font-semibold text-resort-darkgreen">
                      {formatCurrency(c.total_spent, sym)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openHistory(c.id)}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" /> History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={`Guest Profile — ${selectedDetail?.customer?.full_name || ''}`}
      >
        {selectedDetail && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-resort-cream p-4 border border-resort-sand grid sm:grid-cols-2 gap-2">
              <div><span className="text-resort-muted">Email:</span> <strong>{selectedDetail.customer.email}</strong></div>
              <div><span className="text-resort-muted">Phone:</span> <strong>{selectedDetail.customer.contact_number}</strong></div>
              <div className="sm:col-span-2"><span className="text-resort-muted">Address:</span> <strong>{selectedDetail.customer.address || 'Not provided'}</strong></div>
            </div>

            <h4 className="font-serif text-lg font-semibold text-resort-darkgreen">Reservation History</h4>
            <div className="space-y-2">
              {(selectedDetail.reservations || []).map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-resort-sand p-3">
                  <div>
                    <p className="font-mono font-semibold text-resort-darkgreen">{r.booking_code}</p>
                    <p className="text-xs text-resort-muted">
                      {formatDate(r.check_in_date)} → {formatDate(r.check_out_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{formatCurrency(r.total_amount, sym)}</span>
                    <StatusBadge status={r.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
