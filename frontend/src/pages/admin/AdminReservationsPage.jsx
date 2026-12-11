import { useEffect, useState } from 'react';
import { Check, X, Eye, Search, Ban, CheckCheck } from 'lucide-react';
import { reservationService } from '../../services/reservationService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminReservationsPage() {
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '$';

  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await reservationService.getAllAdmin({ status, search, startDate, endDate });
      setReservations(res.reservations || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const handleStatusChange = async (id, nextStatus) => {
    setFeedback('');
    setError('');
    try {
      const res = await reservationService.updateStatusAdmin(id, {
        status: nextStatus,
        adminNotes: adminNotes || undefined,
      });
      setFeedback(res.message);
      setSelected(null);
      setAdminNotes('');
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">Reservation Management</h1>
        <p className="text-sm text-resort-muted">Review incoming requests, prevent overlaps, and update booking statuses</p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="card-resort p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-resort-muted" />
            <input
              type="text"
              placeholder="Code, guest, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-resort pl-9"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-resort">
            {['All', 'Pending', 'Confirmed', 'Completed', 'Rejected', 'Cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Check-in From</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-resort" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Check-out Until</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-resort" />
        </div>
        <button type="submit" className="btn-primary py-2.5">Filter</button>
      </form>

      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">{feedback}</div>}
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <Loader label="Loading reservations..." />
      ) : (
        <div className="card-resort overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
                <tr>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-5 py-3">Guest</th>
                  <th className="px-5 py-3">Accommodation</th>
                  <th className="px-5 py-3">Stay Dates</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-resort-sand/60">
                {reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-resort-cream/50">
                    <td className="px-5 py-3.5 font-mono font-semibold text-resort-darkgreen">{r.booking_code}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-resort-charcoal">{r.customer_name}</p>
                      <p className="text-xs text-resort-muted">{r.customer_email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {r.details?.map((d) => `${d.accommodation_name} (×${d.units_booked})`).join(', ')}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {formatDate(r.check_in_date)} → {formatDate(r.check_out_date)}
                      <span className="block text-resort-muted">{r.nights} nights • {r.num_guests} guests</span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{formatCurrency(r.total_amount, sym)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                    <td className="px-5 py-3.5"><StatusBadge status={r.payment?.payment_status || 'Unpaid'} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setSelected(r); setAdminNotes(r.admin_notes || ''); }}
                          className="rounded-lg border border-resort-sand p-1.5 text-resort-darkgreen hover:bg-resort-beige"
                          title="Inspect details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {r.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(r.id, 'Confirmed')}
                              className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                              title="Approve"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(r.id, 'Rejected')}
                              className="rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-700"
                              title="Reject"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {r.status === 'Confirmed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(r.id, 'Completed')}
                              className="rounded-lg bg-teal-600 p-1.5 text-white hover:bg-teal-700"
                              title="Mark Completed"
                            >
                              <CheckCheck className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(r.id, 'Cancelled')}
                              className="rounded-lg bg-stone-600 p-1.5 text-white hover:bg-stone-700"
                              title="Cancel"
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Reservation ${selected?.booking_code || ''}`}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3 rounded-xl bg-resort-cream p-4 border border-resort-sand">
              <div><span className="text-resort-muted">Guest:</span> <strong>{selected.customer_name}</strong></div>
              <div><span className="text-resort-muted">Phone:</span> <strong>{selected.customer_phone}</strong></div>
              <div><span className="text-resort-muted">Email:</span> <strong>{selected.customer_email}</strong></div>
              <div><span className="text-resort-muted">Total:</span> <strong>{formatCurrency(selected.total_amount, sym)}</strong></div>
            </div>
            {selected.special_requests && (
              <div>
                <p className="text-xs font-semibold uppercase text-resort-muted">Guest Requests</p>
                <p className="mt-1 rounded-xl bg-white border border-resort-sand p-3">{selected.special_requests}</p>
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Staff / Admin Notes</label>
              <textarea
                rows="3"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="input-resort"
                placeholder="Internal review notes..."
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {selected.status !== 'Confirmed' && (
                <button type="button" onClick={() => handleStatusChange(selected.id, 'Confirmed')} className="btn-primary py-2 px-4 text-xs">
                  Approve & Confirm
                </button>
              )}
              {selected.status === 'Pending' && (
                <button type="button" onClick={() => handleStatusChange(selected.id, 'Rejected')} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
                  Reject
                </button>
              )}
              {selected.status === 'Confirmed' && (
                <button type="button" onClick={() => handleStatusChange(selected.id, 'Completed')} className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white">
                  Mark Completed
                </button>
              )}
              {['Pending', 'Confirmed'].includes(selected.status) && (
                <button type="button" onClick={() => handleStatusChange(selected.id, 'Cancelled')} className="btn-secondary py-2 px-4 text-xs">
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
