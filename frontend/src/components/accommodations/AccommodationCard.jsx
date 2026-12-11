import { Link } from 'react-router-dom';
import { Users, Maximize2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatCurrency, resolveImageUrl } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';

export default function AccommodationCard({ accommodation, searchParams }) {
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '$';
  const query = searchParams ? `?${new URLSearchParams(searchParams).toString()}` : '';

  return (
    <div className="card-resort group overflow-hidden flex flex-col hover:shadow-soft hover:-translate-y-0.5">
      <div className="relative h-60 overflow-hidden bg-resort-beige">
        <img
          src={resolveImageUrl(accommodation.primary_image)}
          alt={accommodation.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-resort-darkgreen backdrop-blur">
          {accommodation.category}
        </span>
        {accommodation.availability && (
          <span
            className={`absolute top-4 right-4 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur ${
              accommodation.availability.available
                ? 'bg-emerald-900/85 text-white'
                : 'bg-rose-900/85 text-white'
            }`}
          >
            {accommodation.availability.available
              ? `${accommodation.availability.availableUnits} unit(s) left`
              : 'Sold out for dates'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-2xl font-semibold text-resort-darkgreen leading-snug">
            {accommodation.name}
          </h3>
          <div className="text-right shrink-0">
            <span className="text-lg font-bold text-resort-darkgreen">
              {formatCurrency(accommodation.price_per_night, sym)}
            </span>
            <span className="block text-xs text-resort-muted">/ night</span>
          </div>
        </div>

        <p className="mt-2 text-sm text-resort-muted line-clamp-2">
          {accommodation.short_description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-resort-charcoal">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-resort-softgreen" />
            Up to {accommodation.max_guests} guests
          </span>
          {accommodation.size_sqm && (
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="h-4 w-4 text-resort-softgreen" />
              {accommodation.size_sqm} m²
            </span>
          )}
        </div>

        {accommodation.amenities?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {accommodation.amenities.slice(0, 3).map((am) => (
              <span
                key={am.id}
                className="inline-flex items-center gap-1 rounded-lg bg-resort-cream px-2.5 py-1 text-[11px] font-medium text-resort-darkgreen border border-resort-sand/60"
              >
                <CheckCircle2 className="h-3 w-3 text-resort-softgreen" />
                {am.name}
              </span>
            ))}
            {accommodation.amenities.length > 3 && (
              <span className="rounded-lg bg-resort-beige px-2.5 py-1 text-[11px] text-resort-muted">
                +{accommodation.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-6 grid grid-cols-2 gap-3">
          <Link
            to={`/accommodations/${accommodation.slug}${query}`}
            className="btn-secondary py-2.5 px-3 text-xs"
          >
            View Details
          </Link>
          <Link
            to={`/reserve?accommodationId=${accommodation.id}${
              searchParams?.checkIn ? `&checkIn=${searchParams.checkIn}&checkOut=${searchParams.checkOut}&guests=${searchParams.guests || 2}` : ''
            }`}
            className="btn-primary py-2.5 px-3 text-xs"
          >
            Book Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
