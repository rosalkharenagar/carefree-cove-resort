import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Users,
  Search,
  Sparkles,
  Waves,
  UtensilsCrossed,
  Trees,
  Star,
  MapPin,
  Phone,
  Mail,
  ArrowRight,
  PartyPopper,
  CircleDot,
  Trophy,
} from 'lucide-react';
import { accommodationService } from '../../services/accommodationService';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import AccommodationCard from '../../components/accommodations/AccommodationCard';
import { addDays, getTodayDateString } from '../../utils/formatters';

const GALLERY_IMAGES = [
  {
    src: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80',
    caption: 'Swimming Pool & Relaxation Area',
  },
  {
    src: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1000&q=80',
    caption: 'Poolside Nipa Cottages',
  },
  {
    src: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80',
    caption: 'Function Hall for 15+ Group Events',
  },
  {
    src: '/images/billiard-station.webp',
    caption: 'Billiard Station — Open for All Guests',
  },
  {
    src: '/images/sand-volleyball.jpg',
    caption: 'White Sand Volleyball Court',
  },
  {
    src: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1000&q=80',
    caption: 'Clean & Cozy Family Rooms',
  },
];

export default function HomePage() {
  const { resortSettings } = useAuth();
  const navigate = useNavigate();

  const today = getTodayDateString();
  const [checkIn, setCheckIn] = useState(addDays(today, 2));
  const [checkOut, setCheckOut] = useState(addDays(today, 4));
  const [partyType, setPartyType] = useState('Couple');
  const [guests, setGuests] = useState(2);

  const [featured, setFeatured] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      accommodationService.getAll({ featured: 'true' }),
      adminService.getPublicReviews(),
    ])
      .then(([accRes, revRes]) => {
        setFeatured((accRes.accommodations || []).slice(0, 6));
        setReviews((revRes.reviews || []).slice(0, 3));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handlePartyChange = (val) => {
    setPartyType(val);
    if (val === 'Single') setGuests(1);
    else if (val === 'Couple') setGuests(2);
    else if (val === 'Family') setGuests(5);
    else if (val === 'Group 15+') setGuests(15);
  };

  const handleAvailabilitySearch = (e) => {
    e.preventDefault();
    navigate(
      `/accommodations?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&partyType=${encodeURIComponent(partyType)}`
    );
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-resort-deepgreen text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-45"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-resort-deepgreen/70 via-resort-deepgreen/55 to-resort-deepgreen/85" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-resort-gold" />
              {resortSettings.resort_name || 'Carefree Cove Resort'} • Bacolod City
            </span>
            <h1 className="text-4xl sm:text-6xl font-semibold leading-tight text-white">
              Affordable Relaxation for Solo Trips, Couples, Families & Big Barkadas
            </h1>
            <p className="text-base sm:text-lg text-resort-beige/90 max-w-2xl leading-relaxed">
              Welcome to Carefree Cove Resort in Brgy. Bata, Bacolod City—offering budget-friendly
              Single, Couple, Family, and VIP rooms, poolside Nipa Cottages, a Function Hall for
              groups of 15+ persons, plus our Billiard Station and White Sand Volleyball Court open
              for every guest to enjoy.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/accommodations"
                className="btn-primary bg-resort-gold hover:bg-resort-gold/90 text-resort-deepgreen font-bold"
              >
                View Rooms & Rates
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/reserve"
                className="btn-secondary border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                Reserve Now (GCash / PayMaya / Cash)
              </Link>
            </div>
          </div>

          {/* Search Availability Bar */}
          <form
            onSubmit={handleAvailabilitySearch}
            className="mt-12 rounded-2xl border border-white/20 bg-white/95 p-5 shadow-2xl backdrop-blur text-resort-charcoal"
          >
            <div className="grid gap-4 md:grid-cols-5 items-end">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  <Calendar className="h-3.5 w-3.5 text-resort-softgreen" /> Check-In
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
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  <Calendar className="h-3.5 w-3.5 text-resort-softgreen" /> Check-Out
                </label>
                <input
                  type="date"
                  min={addDays(checkIn, 1)}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="input-resort"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  <PartyPopper className="h-3.5 w-3.5 text-resort-softgreen" /> Booking Type
                </label>
                <select
                  value={partyType}
                  onChange={(e) => handlePartyChange(e.target.value)}
                  className="input-resort"
                >
                  <option value="Single">Single (1 person)</option>
                  <option value="Couple">Couple (2 persons)</option>
                  <option value="Family">Family (3–10 persons)</option>
                  <option value="Group 15+">Group (15+ persons)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                  <Users className="h-3.5 w-3.5 text-resort-softgreen" /> Guests
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="input-resort"
                  required
                />
              </div>
              <button type="submit" className="btn-primary w-full py-3">
                <Search className="h-4 w-4" />
                Check Availability
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Accommodations */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-softgreen">
              Affordable Choices
            </p>
            <h2 className="mt-1 text-4xl font-semibold text-resort-darkgreen">
              Rooms, Cottages, VIP & Function Hall
            </h2>
          </div>
          <Link
            to="/accommodations"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-resort-darkgreen hover:text-resort-softgreen"
          >
            View All Options <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-8 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 animate-pulse rounded-2xl bg-resort-beige" />
            ))}
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((acc) => (
              <AccommodationCard key={acc.id} accommodation={acc} />
            ))}
          </div>
        )}
      </section>

      {/* Resort Amenities */}
      <section className="bg-resort-beige/60 border-y border-resort-sand/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-softgreen">
              Everything You Need
            </p>
            <h2 className="mt-1 text-4xl font-semibold text-resort-darkgreen">
              Carefree Cove Amenities
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Waves,
                title: 'Main Swimming Pool',
                desc: 'Refreshing pool for kids and adults right beside our open-air cottages.',
              },
              {
                icon: CircleDot,
                title: 'Billiard Station',
                desc: 'Full-size pool & billiard tables open for anyone—challenge friends, family, or fellow resort guests anytime.',
              },
              {
                icon: Trophy,
                title: 'White Sand Volleyball',
                desc: 'Clean white-sand beach volleyball court ready for casual rallies, barkada games, and friendly tournaments.',
              },
              {
                icon: PartyPopper,
                title: '15+ Group Function Hall',
                desc: 'Spacious hall for birthdays, reunions, church camps, and barkada outings.',
              },
              {
                icon: UtensilsCrossed,
                title: 'Grilling & Picnic Spots',
                desc: 'Bring your favorite food or grill poolside with family and friends.',
              },
              {
                icon: Trees,
                title: 'Peaceful Garden Grounds',
                desc: 'Clean, breezy spaces in Brgy. Bata with free Wi-Fi and parking.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card-resort p-6 space-y-3 hover:shadow-soft">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-resort-cream text-resort-darkgreen border border-resort-sand">
                    <Icon className="h-6 w-6 text-resort-softgreen" />
                  </div>
                  <h3 className="text-2xl font-semibold text-resort-darkgreen">{item.title}</h3>
                  <p className="text-sm text-resort-muted leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-softgreen">
            Resort Gallery
          </p>
          <h2 className="mt-1 text-4xl font-semibold text-resort-darkgreen">
            Snapshots Around Carefree Cove
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_IMAGES.map((img) => (
            <div key={img.caption} className="group relative h-72 overflow-hidden rounded-2xl shadow-card">
              <img
                src={img.src}
                alt={img.caption}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4">
                <p className="text-sm font-medium text-white">{img.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      {reviews.length > 0 && (
        <section className="bg-resort-darkgreen text-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-sage">
                Guest Reviews
              </p>
              <h2 className="mt-1 text-4xl font-semibold text-white">
                What Our Guests Say
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {reviews.map((rev) => (
                <div key={rev.id} className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur space-y-4">
                  <div className="flex items-center gap-1 text-resort-gold">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  {rev.title && <h3 className="text-xl font-semibold text-white">{rev.title}</h3>}
                  <p className="text-sm leading-relaxed text-resort-sand/90">“{rev.comment}”</p>
                  <div className="pt-2 border-t border-white/10 text-xs text-resort-sage">
                    <span className="font-semibold text-white">{rev.customer_name}</span>
                    {rev.accommodation_name && <span> • {rev.accommodation_name}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact Strip */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="card-resort bg-resort-beige/50 p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-3xl font-semibold text-resort-darkgreen">Visit Carefree Cove Resort</h2>
            <p className="text-sm text-resort-muted max-w-xl">
              Need help reserving a cottage, family room, or Function Hall for 15+ guests? Reach out via phone, email, or our social pages.
            </p>
            <div className="flex flex-wrap gap-6 pt-2 text-sm text-resort-darkgreen">
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-resort-softgreen" />{resortSettings.resort_address}</span>
              <span className="inline-flex items-center gap-2"><Phone className="h-4 w-4 text-resort-softgreen" />{resortSettings.resort_phone}</span>
              <span className="inline-flex items-center gap-2"><Mail className="h-4 w-4 text-resort-softgreen" />{resortSettings.resort_email}</span>
            </div>
          </div>
          <Link to="/contact" className="btn-primary shrink-0">
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
