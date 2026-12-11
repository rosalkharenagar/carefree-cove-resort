import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Calendar, Users, Sparkles, AlertCircle, Wallet } from 'lucide-react';
import { accommodationService } from '../../services/accommodationService';
import { reservationService } from '../../services/reservationService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import {
  addDays,
  calculateNights,
  formatCurrency,
  getTodayDateString,
  resolveImageUrl,
} from '../../utils/formatters';

export default function ReservationPage() {
  const [searchParams] = useSearchParams();
  const { user, resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '₱';
  const feePct = Number(resortSettings.reservation_fee_percent || 30);
  const today = getTodayDateString();

  const [accommodations, setAccommodations] = useState([]);
  const [accommodationId, setAccommodationId] = useState(searchParams.get('accommodationId') || '');
  const [checkInDate, setCheckInDate] = useState(searchParams.get('checkIn') || addDays(today, 2));
  const [checkOutDate, setCheckOutDate] = useState(searchParams.get('checkOut') || addDays(today, 3));
  const [partyType, setPartyType] = useState(searchParams.get('partyType') || 'Couple');
  const [unitsBooked, setUnitsBooked] = useState(Number(searchParams.get('units') || 1));
  const [numGuests, setNumGuests] = useState(Number(searchParams.get('guests') || 2));
  const [preferredPaymentMethod, setPreferredPaymentMethod] = useState('GCash');
  const [specialRequests, setSpecialRequests] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [address, setAddress] = useState('');

  const [availability, setAvailability] = useState(null);
  const [availError, setAvailError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);

  useEffect(() => {
    accommodationService.getAll().then((res) => {
      const list = res.accommodations || [];
      setAccommodations(list);
      if (!accommodationId && list.length) {
        setAccommodationId(String(list[0].id));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.full_name || '');
      setEmail((prev) => prev || user.email || '');
      setContactNumber((prev) => prev || user.contact_number || user.phone || '');
      setAddress((prev) => prev || user.address || '');
    }
  }, [user]);

  useEffect(() => {
    if (!accommodationId || !checkInDate || !checkOutDate) return;
    setAvailError('');
    accommodationService
      .checkAvailability(accommodationId, {
        checkIn: checkInDate,
        checkOut: checkOutDate,
        units: unitsBooked,
        guests: numGuests,
      })
      .then((res) => setAvailability(res))
      .catch((err) => {
        setAvailability(null);
        setAvailError(getErrorMessage(err));
      });
  }, [accommodationId, checkInDate, checkOutDate, unitsBooked, numGuests]);

  const handlePartyTypeChange = (type) => {
    setPartyType(type);
    if (type === 'Single') {
      setNumGuests(1);
    } else if (type === 'Couple') {
      setNumGuests(2);
    } else if (type === 'Family') {
      if (numGuests < 3) setNumGuests(4);
    } else if (type === 'Group 15+') {
      if (numGuests < 15) setNumGuests(15);
      const hall = accommodations.find((a) => a.category === 'Function Hall');
      if (hall) setAccommodationId(String(hall.id));
    }
  };

  const selectedAcc = accommodations.find((a) => String(a.id) === String(accommodationId));
  const nights = calculateNights(checkInDate, checkOutDate);
  const totalCost = availability?.totalCost ?? (selectedAcc ? selectedAcc.price_per_night * nights * unitsBooked : 0);
  const requiredReservationFee = Number(((totalCost * feePct) / 100).toFixed(2));
  const remainingBalance = Math.max(0, Number((totalCost - requiredReservationFee).toFixed(2)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await reservationService.create({
        accommodationId: Number(accommodationId),
        checkInDate,
        checkOutDate,
        unitsBooked,
        numGuests,
        partyType,
        preferredPaymentMethod,
        specialRequests,
        fullName,
        email,
        contactNumber,
        address,
      });
      setCreatedBooking(res.reservation);
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdBooking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="card-resort p-8 sm:p-10 text-center space-y-5 shadow-soft">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-resort-softgreen">
            Reservation Submitted
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-resort-darkgreen">
            Thank you, {createdBooking.customer_name || 'Guest'}!
          </h1>
          <p className="text-base font-medium text-resort-darkgreen">
            Thank you for choosing Carefree Cove Resort!
          </p>
          <p className="inline-block rounded-full bg-resort-beige px-4 py-1.5 text-sm font-semibold text-resort-darkgreen">
            Booking Code: {createdBooking.booking_code}
          </p>
          <p className="text-sm text-resort-muted max-w-lg mx-auto">
            We truly appreciate your reservation. Your booking is saved as <strong>Pending</strong>. To confirm your slot, please settle the{' '}
            <strong>{feePct}% Reservation Fee</strong> ({formatCurrency(createdBooking.reservation_fee, sym)}).
          </p>

          <div className="rounded-2xl bg-resort-cream border border-resort-sand p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-resort-muted">Guest</span>
              <span className="font-semibold">{createdBooking.customer_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-resort-muted">Booking Type</span>
              <span className="font-semibold">{createdBooking.party_type} ({createdBooking.num_guests} guests)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-resort-muted">Stay</span>
              <span className="font-semibold">
                {createdBooking.check_in_date?.slice(0, 10)} → {createdBooking.check_out_date?.slice(0, 10)} ({createdBooking.nights} nights)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-resort-muted">Total Amount</span>
              <span className="font-bold text-resort-darkgreen">
                {formatCurrency(createdBooking.total_amount, sym)}
              </span>
            </div>
            <div className="flex justify-between text-emerald-800 border-t border-resort-sand pt-2">
              <span>Required Reservation Fee ({feePct}%)</span>
              <span className="font-bold">{formatCurrency(createdBooking.reservation_fee, sym)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-resort-muted">Preferred Method</span>
              <span className="font-semibold">{createdBooking.preferred_payment_method}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 text-left text-xs text-emerald-950 space-y-1">
            <p className="font-bold">GCash & PayMaya Payment Details:</p>
            <p>
              <strong>GCash:</strong> {resortSettings.gcash_number} — {resortSettings.gcash_name}
            </p>
            <p>
              <strong>PayMaya:</strong> {resortSettings.paymaya_number} — {resortSettings.paymaya_name}
            </p>
            <p className="pt-1 text-emerald-800">
              Paying in Cash? Please pay the {feePct}% reservation fee via GCash/PayMaya or in advance at our resort desk ({resortSettings.resort_phone}), then upload your screenshot from your Customer Dashboard.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Go to My Dashboard to Upload Proof
              </Link>
            ) : (
              <Link to="/register" className="btn-primary">
                Create Customer Account to Track Booking
              </Link>
            )}
            <Link to="/accommodations" className="btn-secondary">
              Browse More Rooms
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-softgreen">
          Carefree Cove Resort Booking
        </p>
        <h1 className="mt-1 text-4xl sm:text-5xl font-semibold text-resort-darkgreen">
          Reserve Your Stay or Group Event
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Party Type & Accommodation */}
          <div className="card-resort p-6 space-y-5">
            <h2 className="text-2xl font-semibold text-resort-darkgreen flex items-center gap-2">
              <Calendar className="h-5 w-5 text-resort-softgreen" /> 1. Choose Group Size, Room & Dates
            </h2>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                Who is booking?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { key: 'Single', sub: '1 person' },
                  { key: 'Couple', sub: '2 persons' },
                  { key: 'Family', sub: '3–10 persons' },
                  { key: 'Group 15+', sub: '15+ persons' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handlePartyTypeChange(opt.key)}
                    className={`rounded-xl border p-3 text-left transition ${
                      partyType === opt.key
                        ? 'border-resort-darkgreen bg-resort-darkgreen text-white'
                        : 'border-resort-sand bg-white text-resort-darkgreen hover:bg-resort-beige'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{opt.key}</span>
                    <span className={`block text-[11px] ${partyType === opt.key ? 'text-resort-sand' : 'text-resort-muted'}`}>
                      {opt.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                Accommodation / Venue
              </label>
              <select
                value={accommodationId}
                onChange={(e) => setAccommodationId(e.target.value)}
                className="input-resort"
                required
              >
                {accommodations.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.category}) — {formatCurrency(acc.price_per_night, sym)}/night • Max {acc.max_guests} guests
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  Check-In Date
                </label>
                <input
                  type="date"
                  min={today}
                  value={checkInDate}
                  onChange={(e) => {
                    setCheckInDate(e.target.value);
                    if (e.target.value >= checkOutDate) setCheckOutDate(addDays(e.target.value, 1));
                  }}
                  className="input-resort"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  Check-Out Date
                </label>
                <input
                  type="date"
                  min={addDays(checkInDate, 1)}
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="input-resort"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  Number of Guests {partyType === 'Group 15+' ? '(Minimum 15)' : ''}
                </label>
                <input
                  type="number"
                  min={partyType === 'Group 15+' ? 15 : 1}
                  max={selectedAcc ? selectedAcc.max_guests * unitsBooked : 60}
                  value={numGuests}
                  onChange={(e) => setNumGuests(Number(e.target.value))}
                  className="input-resort"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  Number of Units / Rooms
                </label>
                <input
                  type="number"
                  min="1"
                  max={selectedAcc ? selectedAcc.total_units : 8}
                  value={unitsBooked}
                  onChange={(e) => setUnitsBooked(Number(e.target.value))}
                  className="input-resort"
                  required
                />
              </div>
            </div>

            {(availError || (availability && !availability.available)) && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {availError || availability?.reason}
              </div>
            )}
          </div>

          {/* Payment Preference & Reservation Fee */}
          <div className="card-resort p-6 space-y-4">
            <h2 className="text-2xl font-semibold text-resort-darkgreen flex items-center gap-2">
              <Wallet className="h-5 w-5 text-resort-softgreen" /> 2. Payment Method & Reservation Fee
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { key: 'GCash', desc: `${resortSettings.gcash_number} (${resortSettings.gcash_name})` },
                { key: 'PayMaya', desc: `${resortSettings.paymaya_number} (${resortSettings.paymaya_name})` },
                { key: 'Cash', desc: `Desk Cash + ${feePct}% Reservation Fee` },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setPreferredPaymentMethod(m.key)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    preferredPaymentMethod === m.key
                      ? 'border-resort-darkgreen bg-resort-beige ring-2 ring-resort-darkgreen/20'
                      : 'border-resort-sand bg-white hover:bg-resort-cream'
                  }`}
                >
                  <span className="block text-sm font-bold text-resort-darkgreen">{m.key}</span>
                  <span className="block text-[11px] text-resort-muted mt-0.5">{m.desc}</span>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950 leading-relaxed">
              <strong>Reservation Fee Notice ({feePct}%):</strong>{' '}
              {preferredPaymentMethod === 'Cash'
                ? resortSettings.cash_payment_note
                : `Send your ${feePct}% reservation fee (${formatCurrency(requiredReservationFee, sym)}) or full payment to ${preferredPaymentMethod}: ${resortSettings.gcash_number} (${resortSettings.gcash_name}), then upload proof from your Customer Dashboard.`}
            </div>
          </div>

          {/* Guest Information */}
          <div className="card-resort p-6 space-y-5">
            <h2 className="text-2xl font-semibold text-resort-darkgreen flex items-center gap-2">
              <Users className="h-5 w-5 text-resort-softgreen" /> 3. Guest Contact Information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Juan Dela Cruz"
                  className="input-resort"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@gmail.com"
                  className="input-resort"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  Mobile Number *
                </label>
                <input
                  type="text"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="09XXXXXXXXX"
                  className="input-resort"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  City / Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Bacolod City"
                  className="input-resort"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                Special Requests / Event Notes
              </label>
              <textarea
                rows="3"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Birthday setup, extra chairs/tables, early check-in request..."
                className="input-resort"
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 card-resort p-6 space-y-5 shadow-soft">
            <h3 className="text-2xl font-semibold text-resort-darkgreen flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-resort-gold" /> Booking Summary
            </h3>

            {selectedAcc && (
              <div className="flex gap-3 items-center pb-4 border-b border-resort-sand">
                <img
                  src={resolveImageUrl(selectedAcc.primary_image)}
                  alt={selectedAcc.name}
                  className="h-16 w-20 rounded-xl object-cover shrink-0"
                />
                <div>
                  <p className="font-semibold text-resort-darkgreen">{selectedAcc.name}</p>
                  <p className="text-xs text-resort-muted">
                    {selectedAcc.category} • {formatCurrency(selectedAcc.price_per_night, sym)}/night
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-resort-muted">Booking Type</span>
                <span className="font-medium">{partyType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-resort-muted">Check-in</span>
                <span className="font-medium">{checkInDate} ({resortSettings.check_in_time || '14:00'})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-resort-muted">Check-out</span>
                <span className="font-medium">{checkOutDate} ({resortSettings.check_out_time || '12:00'})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-resort-muted">Duration</span>
                <span className="font-medium">{nights} night(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-resort-muted">Units & Guests</span>
                <span className="font-medium">{unitsBooked} unit(s) • {numGuests} guest(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-resort-muted">Payment Method</span>
                <span className="font-semibold text-resort-darkgreen">{preferredPaymentMethod}</span>
              </div>
            </div>

            <div className="border-t border-resort-sand pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-resort-darkgreen">Total Stay Cost</span>
                <span className="text-2xl font-bold text-resort-darkgreen">
                  {formatCurrency(totalCost, sym)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-emerald-800 bg-emerald-50 rounded-lg px-3 py-2">
                <span>Required Reservation Fee ({feePct}%)</span>
                <strong>{formatCurrency(requiredReservationFee, sym)}</strong>
              </div>
              <div className="flex items-center justify-between text-xs text-resort-muted px-1">
                <span>Balance Upon Check-In</span>
                <span>{formatCurrency(remainingBalance, sym)}</span>
              </div>
            </div>

            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || (availability && !availability.available)}
              className="btn-primary w-full py-3.5"
            >
              {submitting ? 'Submitting Reservation...' : 'Confirm Reservation'}
            </button>

            <p className="text-[11px] leading-relaxed text-resort-muted text-center">
              {resortSettings.reservation_policy}
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
