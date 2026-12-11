import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { accommodationService } from '../../services/accommodationService';

export default function AvailabilityCalendar({ accommodationId }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [calendar, setCalendar] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    accommodationService
      .getCalendar(accommodationId, month)
      .then((res) => {
        if (active) setCalendar(res.calendar);
      })
      .catch(() => {
        if (active) setCalendar(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accommodationId, month]);

  const shiftMonth = (delta) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(d.toISOString().slice(0, 7));
  };

  const firstWeekday = calendar?.startDate
    ? new Date(`${calendar.startDate}T00:00:00Z`).getUTCDay()
    : 0;

  const monthLabel = new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <div className="rounded-2xl border border-resort-sand bg-white p-5">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-serif text-xl font-semibold text-resort-darkgreen">
          Live Availability Calendar
        </h4>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-lg border border-resort-sand p-1.5 hover:bg-resort-beige"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4 text-resort-darkgreen" />
          </button>
          <span className="min-w-[130px] text-center text-sm font-semibold text-resort-darkgreen">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="rounded-lg border border-resort-sand p-1.5 hover:bg-resort-beige"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4 text-resort-darkgreen" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-resort-muted mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-resort-muted">Loading availability...</div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstWeekday }).map((_, idx) => (
            <div key={`empty-${idx}`} />
          ))}
          {(calendar?.days || []).map((day) => {
            const dayNum = Number(day.date.slice(-2));
            return (
              <div
                key={day.date}
                title={`${day.date}: ${day.availableUnits} of ${day.totalUnits} unit(s) available`}
                className={`rounded-lg border p-2 text-center text-xs transition ${
                  day.isAvailable
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-700 line-through'
                }`}
              >
                <div className="font-semibold">{dayNum}</div>
                <div className="text-[10px] opacity-80">
                  {day.isAvailable ? `${day.availableUnits} left` : 'Full'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-center gap-4 text-xs text-resort-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-200 border border-emerald-400" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-rose-200 border border-rose-400" /> Fully Booked
        </span>
      </div>
    </div>
  );
}
