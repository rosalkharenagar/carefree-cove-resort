import { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import { exportDataToExcel, exportTableToPDF } from '../../utils/exportReports';
import { formatCurrency } from '../../utils/formatters';

export default function AdminReportsPage() {
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '$';

  const [reports, setReports] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await adminService.getReports(params);
      setReports(res.reports);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportPDF = () => {
    if (!reports) return;
    exportTableToPDF({
      title: 'Carefree Cove Resort — Popular Accommodations & Revenue Report',
      subtitle: `Generated ${new Date().toLocaleDateString()}`,
      columns: ['Accommodation', 'Category', 'Rate', 'Bookings', 'Units Booked', 'Generated Value'],
      rows: reports.popularAccommodations.map((a) => [
        a.name,
        a.category,
        `PHP ${Number(a.price_per_night).toFixed(2)}`,
        a.bookings_count,
        a.units_booked,
        `PHP ${Number(a.generated_value).toFixed(2)}`,
      ]),
      filename: 'carefree-cove-accommodations-report',
    });
  };

  const handleExportExcel = () => {
    if (!reports) return;
    exportDataToExcel({
      sheetName: 'Monthly Reservations',
      data: reports.monthly.map((m) => ({
        Period: m.period,
        Reservations: m.reservation_count,
        Booked_Value: m.booked_value,
      })),
      filename: 'resort-reservations-report',
    });
  };

  if (loading) return <Loader label="Compiling analytics and reports..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-resort-darkgreen">Reports & Analytics</h1>
          <p className="text-sm text-resort-muted">Daily, monthly, and annual reservations, revenue breakdowns, and guest insights</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleExportPDF} className="btn-secondary py-2 px-4 text-xs">
            <FileDown className="h-4 w-4" /> Export PDF
          </button>
          <button type="button" onClick={handleExportExcel} className="btn-primary py-2 px-4 text-xs">
            <FileSpreadsheet className="h-4 w-4" /> Export Excel
          </button>
        </div>
      </div>

      {/* Date Filter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="card-resort p-4 flex flex-wrap gap-3 items-end"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-resort" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-resort" />
        </div>
        <button type="submit" className="btn-primary py-2.5">Refresh</button>
      </form>

      {/* Summary Periods */}
      <div className="grid gap-6 lg:grid-cols-3">
        {[
          { title: 'Daily Reservations', rows: reports?.daily || [] },
          { title: 'Monthly Reservations', rows: reports?.monthly || [] },
          { title: 'Annual Reservations', rows: reports?.annual || [] },
        ].map((block) => (
          <div key={block.title} className="card-resort overflow-hidden">
            <div className="border-b border-resort-sand px-5 py-3.5 font-serif text-lg font-semibold text-resort-darkgreen">
              {block.title}
            </div>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-resort-cream text-resort-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Period</th>
                    <th className="px-4 py-2.5">Count</th>
                    <th className="px-4 py-2.5 text-right">Booked Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-resort-sand/60">
                  {block.rows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2.5 font-medium">{String(r.period).slice(0, 10)}</td>
                      <td className="px-4 py-2.5">{r.reservation_count}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(r.booked_value, sym)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Popular Accommodations */}
      <div className="card-resort overflow-hidden">
        <div className="border-b border-resort-sand px-6 py-4 font-serif text-xl font-semibold text-resort-darkgreen">
          Most Popular Accommodations
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
              <tr>
                <th className="px-6 py-3">Accommodation</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Bookings</th>
                <th className="px-6 py-3">Units Booked</th>
                <th className="px-6 py-3 text-right">Generated Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-resort-sand/60">
              {(reports?.popularAccommodations || []).map((a) => (
                <tr key={a.id}>
                  <td className="px-6 py-3 font-semibold text-resort-darkgreen">{a.name}</td>
                  <td className="px-6 py-3">{a.category}</td>
                  <td className="px-6 py-3">{a.bookings_count}</td>
                  <td className="px-6 py-3">{a.units_booked}</td>
                  <td className="px-6 py-3 text-right font-semibold">{formatCurrency(a.generated_value, sym)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revenue by Method & Customer Bookings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-resort overflow-hidden">
          <div className="border-b border-resort-sand px-6 py-4 font-serif text-xl font-semibold text-resort-darkgreen">
            Verified Revenue by Payment Method
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
              <tr>
                <th className="px-6 py-3">Method</th>
                <th className="px-6 py-3">Transactions</th>
                <th className="px-6 py-3 text-right">Total Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-resort-sand/60">
              {(reports?.revenueByMethod || []).map((m) => (
                <tr key={m.payment_method}>
                  <td className="px-6 py-3 font-medium">{m.payment_method}</td>
                  <td className="px-6 py-3">{m.transaction_count}</td>
                  <td className="px-6 py-3 text-right font-semibold text-resort-darkgreen">
                    {formatCurrency(m.total_amount, sym)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card-resort overflow-hidden">
          <div className="border-b border-resort-sand px-6 py-4 font-serif text-xl font-semibold text-resort-darkgreen">
            Top Customer Booking Report
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-resort-cream text-xs uppercase text-resort-muted">
              <tr>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Bookings</th>
                <th className="px-6 py-3 text-right">Confirmed Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-resort-sand/60">
              {(reports?.customerReports || []).slice(0, 8).map((c) => (
                <tr key={c.id}>
                  <td className="px-6 py-3">
                    <span className="font-medium text-resort-darkgreen">{c.full_name}</span>
                    <span className="block text-xs text-resort-muted">{c.email}</span>
                  </td>
                  <td className="px-6 py-3">{c.total_bookings}</td>
                  <td className="px-6 py-3 text-right font-semibold">{formatCurrency(c.confirmed_spend, sym)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
