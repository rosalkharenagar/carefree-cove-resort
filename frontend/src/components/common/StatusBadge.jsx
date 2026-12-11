const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Completed: 'bg-teal-50 text-teal-800 border-teal-200',
  Cancelled: 'bg-stone-100 text-stone-700 border-stone-300',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  Unpaid: 'bg-rose-50 text-rose-800 border-rose-200',
  'Partially Paid': 'bg-amber-50 text-amber-800 border-amber-200',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Refunded: 'bg-slate-100 text-slate-700 border-slate-300',
  'Pending Verification': 'bg-amber-50 text-amber-800 border-amber-200',
  Verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Maintenance: 'bg-amber-50 text-amber-800 border-amber-200',
  Inactive: 'bg-stone-100 text-stone-600 border-stone-300',
};

export default function StatusBadge({ status }) {
  const classes = STATUS_STYLES[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}>
      {status}
    </span>
  );
}
