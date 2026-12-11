import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatters';

export default function SecretaryInquiriesPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getContactMessages()
      .then((res) => setMessages(res.messages || []))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkRead = async (id) => {
    await adminService.updateContactMessage(id, { status: 'Read' });
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'Read' } : m)));
  };

  if (loading) return <Loader label="Loading guest inquiries..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">Guest Inquiries</h1>
        <p className="text-sm text-resort-muted">Messages submitted through the Contact Us page</p>
      </div>

      <div className="card-resort p-6 space-y-3">
        {messages.length === 0 ? (
          <p className="text-sm text-resort-muted text-center py-8">No inquiries received yet.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-resort-sand bg-resort-cream p-4 space-y-1.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-resort-darkgreen flex items-center gap-2">
                  <Mail className="h-4 w-4 text-resort-softgreen" />
                  {m.subject} — {m.full_name} ({m.email})
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-resort-muted">{formatDate(m.created_at)}</span>
                  <span className="rounded-full bg-white border border-resort-sand px-2.5 py-0.5 text-xs font-semibold">
                    {m.status}
                  </span>
                  {m.status === 'New' && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(m.id)}
                      className="text-xs font-semibold text-resort-softgreen hover:underline"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-resort-charcoal">{m.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
