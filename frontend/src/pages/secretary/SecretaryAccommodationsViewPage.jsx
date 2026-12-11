import { useEffect, useState } from 'react';
import { accommodationService } from '../../services/accommodationService';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import { formatCurrency, resolveImageUrl } from '../../utils/formatters';

export default function SecretaryAccommodationsViewPage() {
  const { resortSettings } = useAuth();
  const sym = resortSettings.currency_symbol || '₱';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    accommodationService
      .getAll({ includeInactive: 'true' })
      .then((res) => setItems(res.accommodations || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading rooms & rates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">Rooms, Cottages & Function Hall</h1>
        <p className="text-sm text-resort-muted">
          Front-desk reference for capacities, unit counts, and nightly rates (Admin manages edits & pricing)
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {items.map((acc) => (
          <div key={acc.id} className="card-resort overflow-hidden flex flex-col">
            <div className="relative h-44 bg-resort-beige">
              <img
                src={resolveImageUrl(acc.primary_image)}
                alt={acc.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-3 right-3">
                <StatusBadge status={acc.status} />
              </div>
            </div>
            <div className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-resort-softgreen">
                    {acc.category}
                  </span>
                  <h3 className="text-xl font-semibold text-resort-darkgreen">{acc.name}</h3>
                </div>
                <span className="font-bold text-resort-darkgreen">
                  {formatCurrency(acc.price_per_night, sym)}
                </span>
              </div>
              <p className="text-xs text-resort-muted">{acc.short_description}</p>
              <p className="text-xs font-medium text-resort-charcoal pt-1">
                Max {acc.max_guests} guests • {acc.total_units} unit(s)
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
