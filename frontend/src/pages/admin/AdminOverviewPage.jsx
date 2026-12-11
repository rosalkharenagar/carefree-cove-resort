import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Users,
  BedDouble,
  DollarSign,
  Clock,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import { formatCurrency, formatDate } from '../../utils/formatters';

const PIE_COLORS = ['#D97706', '#059669', '#0D9488', '#78716C', '#E11D48'];

export default function AdminOverviewPage() {
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '$';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getOverview()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading dashboard analytics..." />;

  const kpis = data?.kpis || {};
  const cards = [
    { label: 'Total Reservations', value: kpis.totalReservations, icon: CalendarCheck, color: 'text-resort-darkgreen bg-resort-beige' },
    { label: 'Pending Approvals', value: kpis.pendingReservations, icon: Clock, color: 'text-amber-700 bg-amber-50' },
    { label: 'Confirmed Stays', value: kpis.confirmedReservations, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Total Revenue', value: formatCurrency(kpis.totalRevenue, sym), icon: DollarSign, color: 'text-emerald-800 bg-emerald-100' },
    { label: 'Total Customers', value: kpis.totalCustomers, icon: Users, color: 'text-resort-darkgreen bg-resort-beige' },
    { label: 'Total Accommodations', value: kpis.totalAccommodations, icon: Building2, color: 'text-resort-darkgreen bg-resort-beige' },
    { label: 'Available Types', value: kpis.availableAccommodations, icon: BedDouble, color: 'text-teal-700 bg-teal-50' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">Dashboard Overview</h1>
        <p className="text-sm text-resort-muted">Real-time resort occupancy, bookings, and verified revenue</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card-resort p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-resort-muted">{c.label}</p>
                <p className="mt-1 text-2xl font-bold text-resort-darkgreen">{c.value ?? 0}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${c.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 card-resort p-6">
          <h2 className="text-xl font-semibold text-resort-darkgreen mb-4">
            Monthly Revenue & Booking Activity
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthlyChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4D9C5" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="revenue" name="Verified Revenue (₱)" fill="#1B3B2B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="reservations" name="Reservations" fill="#8FA893" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-resort p-6">
          <h2 className="text-xl font-semibold text-resort-darkgreen mb-4">Reservation Status Mix</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.statusBreakdown || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {(data?.statusBreakdown || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Reservations */}
      <div className="card-resort overflow-hidden">
        <div className="flex items-center justify-between border-b border-resort-sand px-6 py-4">
          <h2 className="text-xl font-semibold text-resort-darkgreen">Recent Reservations</h2>
          <Link to="/admin/reservations" className="text-xs font-semibold text-resort-softgreen hover:underline">
            Manage All →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
              <tr>
                <th className="px-6 py-3">Booking Code</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Dates</th>
                <th className="px-6 py-3">Total</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-resort-sand/60">
              {(data?.recentReservations || []).map((r) => (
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
