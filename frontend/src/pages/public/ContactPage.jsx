import { useState } from 'react';
import { Mail, MapPin, Phone, Send, CheckCircle2, Facebook, Instagram } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';

export default function ContactPage() {
  const { user, resortSettings } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');
    try {
      const res = await adminService.submitContact({ fullName, email, phone, subject, message });
      setSuccess(res.message);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-softgreen">
          Get in Touch
        </p>
        <h1 className="mt-1 text-5xl font-semibold text-resort-darkgreen">Contact Carefree Cove Resort</h1>
        <p className="mt-2 text-sm text-resort-muted">
          Questions about cottage rentals, family rooms, Function Hall events (15+ persons), or GCash/PayMaya reservation fees? Message us anytime.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6">
          <div className="card-resort p-6 space-y-5">
            <h2 className="text-2xl font-semibold text-resort-darkgreen">Resort Information</h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-resort-softgreen shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-resort-darkgreen">Location</p>
                  <p className="text-resort-muted">{resortSettings.resort_address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-resort-softgreen shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-resort-darkgreen">Contact Number</p>
                  <p className="text-resort-muted">{resortSettings.resort_phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-resort-softgreen shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-resort-darkgreen">Gmail / Email</p>
                  <p className="text-resort-muted">{resortSettings.resort_email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Facebook className="h-5 w-5 text-resort-softgreen shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-resort-darkgreen">Facebook</p>
                  <p className="text-resort-muted">{resortSettings.social_facebook || 'Carefree Cove Resort'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Instagram className="h-5 w-5 text-resort-softgreen shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-resort-darkgreen">Instagram</p>
                  <p className="text-resort-muted">{resortSettings.social_instagram || 'Carefree Cove Resort'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card-resort overflow-hidden p-6 bg-resort-beige text-center space-y-2">
            <MapPin className="h-8 w-8 mx-auto text-resort-darkgreen" />
            <p className="font-serif text-xl font-semibold text-resort-darkgreen">Carefree Cove Resort</p>
            <p className="text-xs text-resort-muted">
              Prk. Sawmill 3, Brgy. Bata, Bacolod City, Negros Occidental, 6100, Philippines
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-2 card-resort p-8 space-y-5">
          <h2 className="text-2xl font-semibold text-resort-darkgreen">Send a Message</h2>

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              {success}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-resort"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                Email *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-resort"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-resort"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
                Subject *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Cottage booking, 15+ group inquiry..."
                className="input-resort"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
              Message *
            </label>
            <textarea
              rows="5"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help plan your visit?"
              className="input-resort"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary">
            <Send className="h-4 w-4" />
            {loading ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
