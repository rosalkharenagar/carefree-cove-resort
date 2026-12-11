import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Users,
  Maximize2,
  BedDouble,
  CheckCircle2,
  ArrowLeft,
  Star,
  Calendar,
} from 'lucide-react';
import { accommodationService } from '../../services/accommodationService';
import { useAuth } from '../../context/AuthContext';
import AvailabilityCalendar from '../../components/accommodations/AvailabilityCalendar';
import Loader from '../../components/common/Loader';
import {
  addDays,
  formatCurrency,
  getTodayDateString,
  resolveImageUrl,
} from '../../utils/formatters';

export default function AccommodationDetailsPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '₱';
  const feePct = Number(resortSettings.reservation_fee_percent || 30);

  const today = getTodayDateString();
  const [accommodation, setAccommodation] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [loading, setLoading] = useState(true);

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || addDays(today, 2));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || addDays(today, 3));
  const [units, setUnits] = useState(1);
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');

  useEffect(() => {
    setLoading(true);
    accommodationService
      .getOne(idOrSlug)
      .then((res) => {
        const acc = res.accommodation;
        setAccommodation(acc);
        setActiveImage(acc?.images?.[0]?.image_url || '');
        if (acc && !searchParams.get('guests')) {
          setGuests(acc.category === 'Function Hall' ? 15 : Math.min(2, acc.max_guests));
        }
      })
      .catch(() => setAccommodation(null))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idOrSlug]);

  useEffect(() => {
    if (!accommodation?.id || !checkIn || !checkOut) return;
    setQuoteError('');
    accommodationService
      .checkAvailability(accommodation.id, { checkIn, checkOut, units, guests })
      .then((res) => setQuote(res))
      .catch((err) => {
        setQuote(null);
        setQuoteError(err?.response?.data?.message || 'Unable to verify dates.');
      });
  }, [accommodation?.id, checkIn, checkOut, units, guests]);

  if (loading) return <Loader label="Loading accommodation details..." />;
  if (!accommodation) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h2 className="text-3xl font-semibold text-resort-darkgreen">Accommodation not found</h2>
        <Link to="/accommodations" className="btn-primary">
          Back to Rooms & Cottages
        </Link>
      </div>
    );
  }

  const handleProceedToBooking = () => {
    const partyGuess =
      guests >= 15 ? 'Group 15+' : guests === 1 ? 'Single' : guests === 2 ? 'Couple' : 'Family';
    navigate(
      `/reserve?accommodationId=${accommodation.id}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&units=${units}&partyType=${encodeURIComponent(partyGuess)}`
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/accommodations"
        className="inline-flex items-center gap-2 text-sm font-medium text-resort-muted hover:text-resort-darkgreen mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Rooms & Cottages
      </Link>

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-3xl bg-resort-beige h-[420px] shadow-soft">
              <img
                src={resolveImageUrl(activeImage)}
                alt={accommodation.name}
                className="h-full w-full object-cover"
              />
            </div>
            {accommodation.images?.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {accommodation.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImage(img.image_url)}
                    className={`overflow-hidden rounded-xl h-20 border-2 transition ${
                      activeImage === img.image_url
                        ? 'border-resort-darkgreen'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveImageUrl(img.image_url)}
                      alt={img.caption || accommodation.name}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-resort-beige px-3.5 py-1 text-xs font-semibold text-resort-darkgreen">
                {accommodation.category}
              </span>
              <span className="text-xs text-resort-muted">
                {accommodation.total_units} total unit(s) available on property
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold text-resort-darkgreen">
              {accommodation.name}
            </h1>

            <div className="flex flex-wrap gap-6 py-2 text-sm text-resort-charcoal border-y border-resort-sand/70">
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-resort-softgreen" />
                Max {accommodation.max_guests} guests / unit
              </span>
              {accommodation.size_sqm && (
                <span className="inline-flex items-center gap-2">
                  <Maximize2 className="h-4 w-4 text-resort-softgreen" />
                  {accommodation.size_sqm} m²
                </span>
              )}
              {accommodation.bed_configuration && (
                <span className="inline-flex items-center gap-2">
                  <BedDouble className="h-4 w-4 text-resort-softgreen" />
                  {accommodation.bed_configuration}
                </span>
              )}
            </div>

            <p className="text-base leading-relaxed text-resort-muted">
              {accommodation.description}
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-resort-darkgreen">Included Amenities</h2>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {(accommodation.amenities || []).map((am) => (
                <div
                  key={am.id}
                  className="flex items-center gap-2.5 rounded-xl border border-resort-sand bg-white px-4 py-3 text-sm text-resort-darkgreen"
                >
                  <CheckCircle2 className="h-4 w-4 text-resort-softgreen shrink-0" />
                  {am.name}
                </div>
              ))}
            </div>
          </div>

          <AvailabilityCalendar accommodationId={accommodation.id} />

          {accommodation.reviews?.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-resort-darkgreen">Guest Reviews</h2>
              <div className="space-y-3">
                {accommodation.reviews.map((rv) => (
                  <div key={rv.id} className="card-resort p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-resort-darkgreen">{rv.customer_name}</span>
                      <div className="flex items-center gap-0.5 text-resort-gold">
                        {Array.from({ length: rv.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    {rv.title && <p className="text-sm font-semibold text-resort-charcoal">{rv.title}</p>}
                    <p className="text-sm text-resort-muted">{rv.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-24 card-resort p-6 space-y-5 shadow-soft">
            <div className="flex items-baseline justify-between border-b border-resort-sand pb-4">
              <div>
                <span className="text-3xl font-bold text-resort-darkgreen">
                  {formatCurrency(accommodation.price_per_night, sym)}
                </span>
                <span className="text-sm text-resort-muted"> / night</span>
              </div>
              <span className="text-xs font-semibold text-resort-softgreen">
                {accommodation.status}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-resort-darkgreen">
                  <Calendar className="h-3.5 w-3.5 text-resort-softgreen" /> Check-In Date
                </label>
                <input
                  type="date"
                  min={today}
                  value={checkIn}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1));
                  }}
                  className="input-resort"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-resort-darkgreen">
                  <Calendar className="h-3.5 w-3.5 text-resort-softgreen" /> Check-Out Date
                </label>
                <input
                  type="date"
                  min={addDays(checkIn, 1)}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="input-resort"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Guests</label>
                  <input
                    type="number"
                    min="1"
                    max={accommodation.max_guests * units}
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="input-resort"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Units</label>
                  <input
                    type="number"
                    min="1"
                    max={accommodation.total_units}
                    value={units}
                    onChange={(e) => setUnits(Number(e.target.value))}
                    className="input-resort"
                  />
                </div>
              </div>
            </div>

            {quoteError ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                {quoteError}
              </div>
            ) : quote ? (
              <div
                className={`rounded-xl border p-4 space-y-2 text-sm ${
                  quote.available
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                <p className="text-xs font-semibold">{quote.reason}</p>
                {quote.available && (
                  <div className="pt-2 border-t border-emerald-200/70 space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-sm">
                      <span>{quote.nights} night(s) × {units} unit(s)</span>
                      <span>{formatCurrency(quote.totalCost, sym)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-800">
                      <span>Required Reservation Fee ({feePct}%)</span>
                      <strong>{formatCurrency((quote.totalCost * feePct) / 100, sym)}</strong>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            <button
              type="button"
              disabled={!quote?.available}
              onClick={handleProceedToBooking}
              className="btn-primary w-full py-3.5"
            >
              Reserve This Stay
            </button>

            <p className="text-center text-xs text-resort-muted">
              Accepts <strong>GCash</strong>, <strong>PayMaya</strong>, or <strong>Cash</strong> (30% reservation fee required).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
