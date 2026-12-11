import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Search, Users } from 'lucide-react';
import { accommodationService } from '../../services/accommodationService';
import AccommodationCard from '../../components/accommodations/AccommodationCard';
import Loader from '../../components/common/Loader';
import { addDays, getTodayDateString } from '../../utils/formatters';

const CATEGORIES = ['All', 'Single Room', 'Couple Room', 'Family Room', 'Cottage', 'Function Hall', 'VIP'];

export default function AccommodationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getTodayDateString();

  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [guests, setGuests] = useState(searchParams.get('guests') || '');
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [searchText, setSearchText] = useState('');
  const [accommodations, setAccommodations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAccommodations = async (overrides = {}) => {
    setLoading(true);
    setError('');
    try {
      const params = {
        category: overrides.category ?? category,
        guests: overrides.guests ?? guests,
        checkIn: overrides.checkIn ?? checkIn,
        checkOut: overrides.checkOut ?? checkOut,
        search: overrides.search ?? searchText,
      };
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== '' && v !== 'All')
      );
      const res = await accommodationService.getAll(cleanParams);
      setAccommodations(res.accommodations || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load accommodations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccommodations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    const nextParams = {};
    if (category !== 'All') nextParams.category = category;
    if (guests) nextParams.guests = guests;
    if (checkIn && checkOut) {
      nextParams.checkIn = checkIn;
      nextParams.checkOut = checkOut;
    }
    setSearchParams(nextParams);
    fetchAccommodations();
  };

  const handleClear = () => {
    setCategory('All');
    setGuests('');
    setCheckIn('');
    setCheckOut('');
    setSearchText('');
    setSearchParams({});
    fetchAccommodations({ category: 'All', guests: '', checkIn: '', checkOut: '', search: '' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-softgreen">
          Accommodations & Event Spaces
        </p>
        <h1 className="mt-1 text-5xl font-semibold text-resort-darkgreen">
          Rooms, Cottages, VIP & Function Hall
        </h1>
        <p className="mt-2 text-sm text-resort-muted">
          Choose options for <strong>Single</strong>, <strong>Couple</strong>, <strong>Family</strong>, or{' '}
          <strong>Group (15+ persons)</strong> stays with real-time availability.
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition ${
              category === cat
                ? 'bg-resort-darkgreen text-white shadow-sm'
                : 'bg-white border border-resort-sand text-resort-darkgreen hover:bg-resort-beige'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search & Availability Filter Bar */}
      <form onSubmit={handleFilterSubmit} className="card-resort p-5 mb-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div>
            <label className="mb-1 block text-xs font-semibold text-resort-darkgreen">Keyword</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-resort-muted" />
              <input
                type="text"
                placeholder="Cottage, VIP, hall..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="input-resort pl-9"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-resort-darkgreen">
              <Calendar className="h-3.5 w-3.5 text-resort-softgreen" /> Check-In
            </label>
            <input
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => {
                setCheckIn(e.target.value);
                if (!checkOut || e.target.value >= checkOut) {
                  setCheckOut(addDays(e.target.value, 1));
                }
              }}
              className="input-resort"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-resort-darkgreen">
              <Calendar className="h-3.5 w-3.5 text-resort-softgreen" /> Check-Out
            </label>
            <input
              type="date"
              min={checkIn ? addDays(checkIn, 1) : addDays(today, 1)}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="input-resort"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-resort-darkgreen">
              <Users className="h-3.5 w-3.5 text-resort-softgreen" /> Min Guests (up to 60)
            </label>
            <input
              type="number"
              min="1"
              max="60"
              placeholder="e.g. 2 or 15"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className="input-resort"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1 py-2.5">
              Apply
            </button>
            <button type="button" onClick={handleClear} className="btn-secondary py-2.5 px-3">
              Reset
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader label="Checking rooms, cottages, and availability..." />
      ) : accommodations.length === 0 ? (
        <div className="card-resort p-12 text-center space-y-3">
          <h3 className="text-2xl font-semibold text-resort-darkgreen">No matching accommodations</h3>
          <p className="text-sm text-resort-muted">
            Try adjusting your guest count (for 15+ guests, choose Function Hall or multiple units), dates, or category.
          </p>
          <button type="button" onClick={handleClear} className="btn-secondary">
            Show All Options
          </button>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {accommodations.map((acc) => (
            <AccommodationCard
              key={acc.id}
              accommodation={acc}
              searchParams={checkIn && checkOut ? { checkIn, checkOut, guests: guests || 2 } : null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
