import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, FileText, PlusCircle, ExternalLink } from 'lucide-react';
import { paymentService } from '../../services/paymentService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import { exportReceiptToPDF } from '../../utils/exportReports';
import { formatCurrency, formatDate, resolveImageUrl } from '../../utils/formatters';

export default function AdminPaymentsPage() {
  const { user, resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '$';

  const [payments, setPayments] = useState([]);
  const [paymentStatus, setPaymentStatus] = useState('All');
  const [verificationStatus, setVerificationStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [recordModalPayment, setRecordModalPayment] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [txRef, setTxRef] = useState('');
  const [notes, setNotes] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await paymentService.getAllAdmin({ paymentStatus, verificationStatus, search });
      setPayments(res.payments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentStatus, verificationStatus]);

  const handleVerify = async (txId, status) => {
    setFeedback('');
    setError('');
    try {
      const res = await paymentService.verifyTransaction(txId, { status });
      setFeedback(res.message);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await paymentService.recordAdmin(recordModalPayment.reservation_id, {
        amount: Number(amount),
        paymentMethod,
        transactionReference: txRef,
        notes,
      });
      setFeedback(res.message);
      setRecordModalPayment(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRefund = async (paymentId) => {
    if (!window.confirm('Mark this payment record as Refunded?')) return;
    try {
      const res = await paymentService.markRefunded(paymentId, 'Refunded by administrator');
      setFeedback(res.message);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDownloadReceipt = async (txId) => {
    const res = await paymentService.getReceipt(txId);
    exportReceiptToPDF(res.receipt, resortSettings);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">Payment Management</h1>
        <p className="text-sm text-resort-muted">Verify GCash/PayMaya proofs, record Cash reservation fees & balances, and issue PDF receipts</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="card-resort p-4 grid gap-3 sm:grid-cols-4 items-end"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Search</label>
          <input
            type="text"
            placeholder="Booking code or guest..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-resort"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Payment Status</label>
          <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="input-resort">
            {['All', 'Unpaid', 'Partially Paid', 'Paid', 'Refunded'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Verification Queue</label>
          <select value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value)} className="input-resort">
            {['All', 'Pending Verification', 'Verified', 'Rejected'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-primary py-2.5">Apply Filters</button>
      </form>

      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">{feedback}</div>}
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <Loader label="Loading payments..." />
      ) : (
        <div className="space-y-4">
          {payments.map((p) => (
            <div key={p.id} className="card-resort p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-resort-sand pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-resort-darkgreen">{p.booking_code}</span>
                    <StatusBadge status={p.payment_status} />
                    <StatusBadge status={p.reservation_status} />
                  </div>
                  <p className="text-sm font-medium text-resort-charcoal mt-1">
                    {p.customer_name} • {p.customer_email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-sm">
                    <span className="text-resort-muted">Paid:</span>{' '}
                    <strong className="text-resort-darkgreen">{formatCurrency(p.amount_paid, sym)}</strong>{' '}
                    <span className="text-resort-muted">/ {formatCurrency(p.total_due, sym)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRecordModalPayment(p);
                      setAmount(p.balance > 0 ? p.balance.toFixed(2) : '');
                      setTxRef('');
                      setNotes('');
                    }}
                    className="btn-primary py-2 px-3.5 text-xs"
                  >
                    <PlusCircle className="h-3.5 w-3.5" /> Record Payment
                  </button>
                  {user?.role === 'admin' && p.payment_status !== 'Refunded' && p.amount_paid > 0 && (
                    <button
                      type="button"
                      onClick={() => handleRefund(p.id)}
                      className="btn-secondary py-2 px-3 text-xs"
                    >
                      Mark Refunded
                    </button>
                  )}
                </div>
              </div>

              {p.transactions?.length ? (
                <div className="space-y-2">
                  {p.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl bg-resort-cream px-4 py-3 text-xs border border-resort-sand/70"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-resort-darkgreen">
                          {formatCurrency(tx.amount, sym)} — {tx.payment_method}
                        </p>
                        <p className="text-resort-muted">
                          Ref: {tx.transaction_reference || 'N/A'} • {formatDate(tx.payment_date)}
                          {tx.receipt_number && ` • Receipt: ${tx.receipt_number}`}
                        </p>
                        {tx.proof_image_url && (
                          <a
                            href={resolveImageUrl(tx.proof_image_url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-resort-softgreen hover:underline"
                          >
                            View Uploaded Proof <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge status={tx.verification_status} />
                        {tx.verification_status === 'Pending Verification' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleVerify(tx.id, 'Verified')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle className="h-3.5 w-3.5" /> Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerify(tx.id, 'Rejected')}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 font-semibold text-white hover:bg-rose-700"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}
                        {tx.verification_status === 'Verified' && (
                          <button
                            type="button"
                            onClick={() => handleDownloadReceipt(tx.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-resort-sand bg-white px-2.5 py-1.5 font-semibold text-resort-darkgreen hover:bg-resort-beige"
                          >
                            <FileText className="h-3.5 w-3.5" /> PDF Receipt
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-resort-muted">No transactions submitted yet.</p>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(recordModalPayment)}
        onClose={() => setRecordModalPayment(null)}
        title={`Record Payment — ${recordModalPayment?.booking_code || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Payment Method</label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input-resort">
              <option value="Cash">Cash (Desk / Reservation Fee)</option>
              <option value="GCash">GCash (09649918494)</option>
              <option value="PayMaya">PayMaya (09649918494)</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Amount ({sym}) *</label>
            <input type="number" step="0.01" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="input-resort" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Reference Number</label>
            <input type="text" value={txRef} onChange={(e) => setTxRef(e.target.value)} placeholder="Optional receipt/bank ref" className="input-resort" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Notes</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="input-resort" />
          </div>
          <button type="submit" className="btn-primary w-full">Save & Issue Receipt</button>
        </form>
      </Modal>
    </div>
  );
}
