import { useEffect, useState } from 'react';
import { Save, Mail } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatters';

export default function AdminSettingsPage() {
  const { loadSettings } = useAuth();
  const [settings, setSettings] = useState({});
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([adminService.getSettings(), adminService.getContactMessages()])
      .then(([setRes, msgRes]) => {
        setSettings(setRes.settings || {});
        setMessages(msgRes.messages || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setError('');
    try {
      await adminService.updateSettings(settings);
      await loadSettings();
      setFeedback('System settings updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = async (id) => {
    await adminService.updateContactMessage(id, { status: 'Read' });
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'Read' } : m)));
  };

  if (loading) return <Loader label="Loading system settings..." />;

  const fields = [
    { key: 'resort_name', label: 'Resort Name' },
    { key: 'resort_tagline', label: 'Resort Tagline' },
    { key: 'resort_email', label: 'Contact Email (Gmail)' },
    { key: 'resort_phone', label: 'Contact Number' },
    { key: 'resort_address', label: 'Resort Location' },
    { key: 'social_facebook', label: 'Facebook Page Name' },
    { key: 'social_instagram', label: 'Instagram Handle / Name' },
    { key: 'check_in_time', label: 'Standard Check-In Time' },
    { key: 'check_out_time', label: 'Standard Check-Out Time' },
    { key: 'currency_code', label: 'Currency Code (PHP)' },
    { key: 'currency_symbol', label: 'Currency Symbol (₱)' },
    { key: 'reservation_fee_percent', label: 'Required Reservation Fee (%)' },
    { key: 'gcash_number', label: 'GCash Number' },
    { key: 'gcash_name', label: 'GCash Account Name' },
    { key: 'paymaya_number', label: 'PayMaya Number' },
    { key: 'paymaya_name', label: 'PayMaya Account Name' },
    { key: 'cash_payment_note', label: 'Cash & Reservation Fee Notice', textarea: true },
    { key: 'reservation_policy', label: 'Reservation Policy', textarea: true },
    { key: 'cancellation_policy', label: 'Cancellation Policy', textarea: true },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-resort-darkgreen">System Settings & Concierge Inbox</h1>
        <p className="text-sm text-resort-muted">Configure resort details, check-in/out hours, policies, and payment options</p>
      </div>

      {feedback && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">{feedback}</div>}
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <form onSubmit={handleSave} className="card-resort p-6 space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          {fields.map((f) => (
            <div key={f.key} className={f.textarea ? 'md:col-span-2' : ''}>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                {f.label}
              </label>
              {f.textarea ? (
                <textarea
                  rows="2"
                  value={settings[f.key] || ''}
                  onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value })}
                  className="input-resort"
                />
              ) : (
                <input
                  type="text"
                  value={settings[f.key] || ''}
                  onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value })}
                  className="input-resort"
                />
              )}
            </div>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-resort-darkgreen cursor-pointer">
          <input
            type="checkbox"
            checked={settings.enable_online_payment_sandbox === 'true'}
            onChange={(e) =>
              setSettings({
                ...settings,
                enable_online_payment_sandbox: e.target.checked ? 'true' : 'false',
              })
            }
          />
          Enable Online Payment Sandbox (Stripe / PayMongo test simulation)
        </label>

        <div>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Contact Messages */}
      <div className="card-resort p-6 space-y-4">
        <h2 className="text-2xl font-semibold text-resort-darkgreen flex items-center gap-2">
          <Mail className="h-5 w-5 text-resort-softgreen" /> Contact Inquiries ({messages.length})
        </h2>
        <div className="space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-resort-sand bg-resort-cream p-4 space-y-1.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-resort-darkgreen">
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
          ))}
        </div>
      </div>
    </div>
  );
}
