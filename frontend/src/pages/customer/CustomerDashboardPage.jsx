import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CreditCard,
  Eye,
  FileText,
  User,
  XCircle,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { reservationService } from '../../services/reservationService';
import { paymentService } from '../../services/paymentService';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import { exportReceiptToPDF } from '../../utils/exportReports';
import { formatCurrency, formatDate, getTodayDateString } from '../../utils/formatters';

export default function CustomerDashboardPage() {
  const { user, refreshUser, resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '₱';
  const feePct = Number(resortSettings.reservation_fee_percent || 30);
  const today = getTodayDateString();

  const [tab, setTab] = useState('upcoming');
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Profile form
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [address, setAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Modals
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [paymentModalBooking, setPaymentModalBooking] = useState(null);
  const [payMethod, setPayMethod] = useState('GCash');
  const [payAmount, setPayAmount] = useState('');
  const [txRef, setTxRef] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [payNotes, setPayNotes] = useState('');
  const [paySubmitting, setPaySubmitting] = useState(false);

  const loadReservations = async () => {
    setLoading(true);
    try {
      const res = await reservationService.getMine();
      setReservations(res.reservations || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setContactNumber(user.contact_number || user.phone || '');
      setAddress(user.address || '');
    }
  }, [user]);

  const currentStays = reservations.filter((r) => {
    const ci = r.check_in_date?.slice(0, 10);
    const co = r.check_out_date?.slice(0, 10);
    return ['Confirmed', 'Pending'].includes(r.status) && ci <= today && co >= today;
  });

  const upcomingStays = reservations.filter((r) => {
    const ci = r.check_in_date?.slice(0, 10);
    return ['Pending', 'Confirmed'].includes(r.status) && ci > today;
  });

  const previousStays = reservations.filter(
    (r) =>
      ['Completed', 'Cancelled', 'Rejected'].includes(r.status) ||
      (r.check_out_date?.slice(0, 10) < today && !['Pending', 'Confirmed'].includes(r.status))
  );

  const displayedList =
    tab === 'current'
      ? currentStays
      : tab === 'upcoming'
      ? upcomingStays
      : tab === 'previous'
      ? previousStays
      : reservations;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback('');
    try {
      await authService.updateProfile({ fullName, contactNumber, address });
      await refreshUser();
      setFeedback('Profile updated successfully.');
    } catch (err) {
      setFeedback(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancel = async (booking) => {
    if (!window.confirm(`Cancel reservation ${booking.booking_code}?`)) return;
    try {
      await reservationService.cancelMine(booking.id, 'Cancelled by customer from dashboard');
      setFeedback(`Reservation ${booking.booking_code} has been cancelled.`);
      loadReservations();
    } catch (err) {
      setFeedback(getErrorMessage(err));
    }
  };

  const openPaymentModal = (booking) => {
    const paid = Number(booking.payment?.amount_paid || 0);
    const balance = Math.max(
      0,
      Number(booking.payment?.total_due || booking.total_amount) - paid
    );
    const suggested = paid === 0 && booking.reservation_fee > 0 ? booking.reservation_fee : balance;
    setPayAmount(Number(suggested).toFixed(2));
    setPayMethod(booking.preferred_payment_method === 'PayMaya' ? 'PayMaya' : 'GCash');
    setTxRef('');
    setProofFile(null);
    setPayNotes('');
    setPaymentModalBooking(booking);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setPaySubmitting(true);
    setFeedback('');
    try {
      const fd = new FormData();
      fd.append('paymentMethod', payMethod);
      fd.append('amount', payAmount);
      fd.append('transactionReference', txRef);
      fd.append('notes', payNotes);
      if (proofFile) fd.append('proof', proofFile);
      await paymentService.submitBankTransfer(paymentModalBooking.id, fd);
      setFeedback(`${payMethod} payment proof submitted! Our Secretary or Admin will verify it shortly.`);
      setPaymentModalBooking(null);
      loadReservations();
    } catch (err) {
      setFeedback(getErrorMessage(err));
    } finally {
      setPaySubmitting(false);
    }
  };

  const handleDownloadReceipt = async (txId) => {
    try {
      const res = await paymentService.getReceipt(txId);
      exportReceiptToPDF(res.receipt, resortSettings);
    } catch (err) {
      setFeedback(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-resort-softgreen">
            Customer Dashboard
          </p>
          <h1 className="text-4xl font-semibold text-resort-darkgreen">
            Welcome, {user?.full_name}
          </h1>
        </div>
        <Link to="/reserve" className="btn-primary">
          + New Reservation
        </Link>
      </div>

      {feedback && (
        <div className="rounded-xl border border-resort-sand bg-resort-beige px-4 py-3 text-sm font-medium text-resort-darkgreen">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-resort-sand pb-3">
        {[
          { key: 'upcoming', label: `Upcoming (${upcomingStays.length})` },
          { key: 'current', label: `Current (${currentStays.length})` },
          { key: 'previous', label: `Previous (${previousStays.length})` },
          { key: 'all', label: `All Bookings (${reservations.length})` },
          { key: 'profile', label: 'My Profile' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === item.key
                ? 'bg-resort-darkgreen text-white'
                : 'bg-white border border-resort-sand text-resort-darkgreen hover:bg-resort-beige'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'profile' ? (
        <form onSubmit={handleSaveProfile} className="card-resort max-w-2xl p-6 space-y-4">
          <h2 className="text-2xl font-semibold text-resort-darkgreen flex items-center gap-2">
            <User className="h-5 w-5 text-resort-softgreen" /> Personal Profile
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-resort" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Email (Read-Only)</label>
            <input type="email" value={user?.email || ''} disabled className="input-resort bg-resort-cream opacity-80" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Contact Number</label>
            <input type="text" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} className="input-resort" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Address</label>
            <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="input-resort" />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      ) : loading ? (
        <Loader label="Loading your reservations..." />
      ) : displayedList.length === 0 ? (
        <div className="card-resort p-12 text-center space-y-3">
          <Calendar className="h-10 w-10 mx-auto text-resort-sage" />
          <h3 className="text-2xl font-semibold text-resort-darkgreen">No reservations in this view</h3>
          <p className="text-sm text-resort-muted">Browse our affordable rooms, cottages, VIP suites, and Function Hall.</p>
          <Link to="/accommodations" className="btn-primary">Explore Rooms & Cottages</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedList.map((booking) => {
            const payStatus = booking.payment?.payment_status || 'Unpaid';
            const balance = Math.max(
              0,
              Number(booking.payment?.total_due || booking.total_amount) - Number(booking.payment?.amount_paid || 0)
            );
            const canPay =
              ['Pending', 'Confirmed'].includes(booking.status) &&
              payStatus !== 'Paid' &&
              payStatus !== 'Refunded' &&
              balance > 0;

            return (
              <div key={booking.id} className="card-resort p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-resort-darkgreen">
                      {booking.booking_code}
                    </span>
                    <StatusBadge status={booking.status} />
                    <StatusBadge status={payStatus} />
                    <span className="rounded-full bg-resort-beige px-2.5 py-0.5 text-xs font-medium text-resort-darkgreen">
                      {booking.party_type} • {booking.preferred_payment_method}
                    </span>
                  </div>
                  <h3 className="text-2xl font-semibold text-resort-darkgreen">
                    {booking.details?.map((d) => `${d.accommodation_name} (×${d.units_booked})`).join(', ')}
                  </h3>
                  <p className="text-sm text-resort-muted">
                    {formatDate(booking.check_in_date)} → {formatDate(booking.check_out_date)} • {booking.nights} night(s) • {booking.num_guests} guest(s)
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-resort-muted">Total Amount</p>
                    <p className="text-xl font-bold text-resort-darkgreen">
                      {formatCurrency(booking.total_amount, sym)}
                    </p>
                    {booking.reservation_fee > 0 && Number(booking.payment?.amount_paid || 0) === 0 && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Res. Fee ({feePct}%): {formatCurrency(booking.reservation_fee, sym)}
                      </p>
                    )}
                    {balance > 0 && booking.status !== 'Cancelled' && booking.status !== 'Rejected' && (
                      <p className="text-xs text-amber-700">Balance: {formatCurrency(balance, sym)}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(booking)}
                      className="btn-secondary py-2 px-3.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                    {canPay && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(booking)}
                        className="btn-primary py-2 px-3.5 text-xs"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Pay / Upload Proof
                      </button>
                    )}
                    {['Pending', 'Confirmed'].includes(booking.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(booking)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Booking Details — ${selectedBooking?.booking_code || ''}`}
      >
        {selectedBooking && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selectedBooking.status} />
              <StatusBadge status={selectedBooking.payment?.payment_status || 'Unpaid'} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3 rounded-xl bg-resort-cream p-4 border border-resort-sand">
              <div><span className="text-resort-muted">Check-In:</span> <strong>{formatDate(selectedBooking.check_in_date)}</strong></div>
              <div><span className="text-resort-muted">Check-Out:</span> <strong>{formatDate(selectedBooking.check_out_date)}</strong></div>
              <div><span className="text-resort-muted">Guests / Type:</span> <strong>{selectedBooking.num_guests} ({selectedBooking.party_type})</strong></div>
              <div><span className="text-resort-muted">Total Stay:</span> <strong>{formatCurrency(selectedBooking.total_amount, sym)}</strong></div>
              <div><span className="text-resort-muted">Reservation Fee ({feePct}%):</span> <strong>{formatCurrency(selectedBooking.reservation_fee, sym)}</strong></div>
              <div><span className="text-resort-muted">Preferred Payment:</span> <strong>{selectedBooking.preferred_payment_method}</strong></div>
            </div>
            {selectedBooking.special_requests && (
              <div>
                <p className="text-xs font-semibold uppercase text-resort-muted">Special Requests</p>
                <p className="mt-1 text-resort-charcoal">{selectedBooking.special_requests}</p>
              </div>
            )}
            <div>
              <h4 className="font-serif text-lg font-semibold text-resort-darkgreen mb-2">Payment History</h4>
              {selectedBooking.payment?.transactions?.length ? (
                <div className="space-y-2">
                  {selectedBooking.payment.transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between rounded-xl border border-resort-sand p-3">
                      <div>
                        <p className="font-semibold text-resort-darkgreen">
                          {formatCurrency(tx.amount, sym)} • {tx.payment_method}
                        </p>
                        <p className="text-xs text-resort-muted">
                          Ref: {tx.transaction_reference || 'N/A'} • {formatDate(tx.payment_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={tx.verification_status} />
                        {tx.verification_status === 'Verified' && (
                          <button
                            type="button"
                            onClick={() => handleDownloadReceipt(tx.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-resort-beige px-2.5 py-1.5 text-xs font-semibold text-resort-darkgreen hover:bg-resort-sand/60"
                          >
                            <FileText className="h-3.5 w-3.5" /> Receipt
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-resort-muted">No payment transactions recorded yet.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* GCash / PayMaya Payment Proof Modal */}
      <Modal
        isOpen={Boolean(paymentModalBooking)}
        onClose={() => setPaymentModalBooking(null)}
        title={`Submit Payment — ${paymentModalBooking?.booking_code || ''}`}
      >
        {paymentModalBooking && (
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {['GCash', 'PayMaya'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMethod(m)}
                  className={`rounded-xl py-2.5 text-xs font-bold transition ${
                    payMethod === m
                      ? 'bg-resort-darkgreen text-white'
                      : 'border border-resort-sand text-resort-darkgreen hover:bg-resort-beige'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-950 space-y-1">
              <p className="font-bold text-sm">Send {payMethod} Payment To:</p>
              <p>
                <strong>Number:</strong>{' '}
                {payMethod === 'GCash' ? resortSettings.gcash_number : resortSettings.paymaya_number}
              </p>
              <p>
                <strong>Account Name:</strong>{' '}
                {payMethod === 'GCash' ? resortSettings.gcash_name : resortSettings.paymaya_name}
              </p>
              <p className="pt-1 text-emerald-800">
                Minimum {feePct}% reservation fee:{' '}
                <strong>{formatCurrency(paymentModalBooking.reservation_fee, sym)}</strong>. Paying Cash later at the resort? Pay your reservation fee here first to confirm your booking.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Amount Paid ({sym}) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="input-resort"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">
                {payMethod} Reference Number *
              </label>
              <input
                type="text"
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder="e.g. 9012345678912"
                className="input-resort"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">
                Screenshot / Proof of Payment *
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-resort-sand p-4 text-xs text-resort-muted hover:bg-resort-cream">
                <Upload className="h-4 w-4 text-resort-softgreen" />
                <span>{proofFile ? proofFile.name : 'Choose GCash/PayMaya screenshot'}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Notes (Optional)</label>
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="Reservation fee / full payment"
                className="input-resort"
              />
            </div>

            <button type="submit" disabled={paySubmitting} className="btn-primary w-full">
              {paySubmitting ? 'Submitting...' : `Submit ${payMethod} Proof for Verification`}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
