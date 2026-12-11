import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Clock, CheckCircle2, CreditCard, Users } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function SecretaryOverviewPage() {
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '₱';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getOverview()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading front-desk overview..." />;

  const kpis = data?.kpis || {};
  const cards = [
    { label: 'Pending Reservations', value: kpis.pendingReservations, icon: Clock, to: '/secretary/reservations' },
    { label: 'Confirmed Stays', value: kpis.confirmedReservations, icon: CheckCircle2, to: '/secretary/reservations' },
    { label: 'Pending GCash/PayMaya Proofs', value: kpis.pendingVerifications, icon: CreditCard, to: '/secretary/payments' },
    { label: 'Registered Guests', value: kpis.totalCustomers, icon: Users, to: '/secretary/customers' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">Front-Desk Overview</h1>
        <p className="text-sm text-resort-muted">
          Daily booking approvals, reservation fee verifications, and guest check-in readiness
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="card-resort p-5 flex items-center justify-between hover:shadow-soft transition"
            >
              <div>
                <p className="text-xs font-medium text-resort-muted">{c.label}</p>
                <p className="mt-1 text-2xl font-bold text-resort-darkgreen">{c.value ?? 0}</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-resort-beige text-resort-darkgreen">
                <Icon className="h-5 w-5" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="card-resort overflow-hidden">
        <div className="flex items-center justify-between border-b border-resort-sand px-6 py-4">
          <h2 className="text-xl font-semibold text-resort-darkgreen flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-resort-softgreen" /> Recent Reservations Queue
          </h2>
          <Link to="/secretary/reservations" className="text-xs font-semibold text-resort-softgreen hover:underline">
            Open Queue →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
              <tr>
                <th className="px-6 py-3">Booking Code</th>
                <th className="px-6 py-3">Guest</th>
                <th className="px-6 py-3">Dates</th>
                <th className="px-6 py-3">Total</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-resort-sand/60">
              {(data?.recentReservations || []).length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-sm text-resort-muted">
                    No reservations yet. New guest bookings will appear here automatically.
                  </td>
                </tr>
              ) : (
                data.recentReservations.map((r) => (
                  <tr key={r.id} className="hover:bg-resort-cream/60">
                    <td className="px-6 py-3.5 font-mono font-semibold text-resort-darkgreen">{r.booking_code}</td>
                    <td className="px-6 py-3.5">{r.customer_name}</td>
                    <td className="px-6 py-3.5 text-xs text-resort-muted">
                      {formatDate(r.check_in_date)} → {formatDate(r.check_out_date)}
                    </td>
                    <td className="px-6 py-3.5 font-semibold">{formatCurrency(r.total_amount, sym)}</td>
                    <td className="px-6 py-3.5"><StatusBadge status={r.status} /></td>
                    <td className="px-6 py-3.5"><StatusBadge status={r.payment_status || 'Unpaid'} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
