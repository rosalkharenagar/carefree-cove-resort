import { Link } from 'react-router-dom';
import { Leaf, Mail, MapPin, Phone, Clock, Facebook, Instagram } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Footer() {
  const { resortSettings } = useAuth();

  return (
    <footer className="bg-resort-deepgreen text-resort-cream">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-resort-softgreen/30 text-resort-cream">
                <Leaf className="h-5 w-5" />
              </span>
              <span className="font-serif text-2xl font-semibold">
                {resortSettings.resort_name || 'Carefree Cove Resort'}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-resort-sand/85">
              {resortSettings.resort_tagline ||
                'Your affordable getaway for solo travelers, couples, families, and barkada groups of 15+ in Bacolod City.'}
            </p>
            <div className="space-y-1.5 text-xs text-resort-sand/85 pt-1">
              <p className="flex items-center gap-2">
                <Facebook className="h-4 w-4 text-resort-sage" />
                Facebook: {resortSettings.social_facebook || 'Carefree Cove Resort'}
              </p>
              <p className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-resort-sage" />
                Instagram: {resortSettings.social_instagram || 'Carefree Cove Resort'}
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-white mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm text-resort-sand/85">
              <li><Link to="/" className="hover:text-white transition">Home</Link></li>
              <li><Link to="/about" className="hover:text-white transition">About Carefree Cove</Link></li>
              <li><Link to="/accommodations" className="hover:text-white transition">Rooms, Cottages & Function Hall</Link></li>
              <li><Link to="/reserve" className="hover:text-white transition">Reserve a Stay</Link></li>
              <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-white mb-4">Policies & Payments</h4>
            <ul className="space-y-3 text-sm text-resort-sand/85">
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 mt-0.5 text-resort-sage shrink-0" />
                <span>
                  Check-in: {resortSettings.check_in_time || '14:00'} <br />
                  Check-out: {resortSettings.check_out_time || '12:00'}
                </span>
              </li>
              <li className="text-xs leading-relaxed text-resort-sand/75">
                GCash & PayMaya: {resortSettings.gcash_number || '09649918494'} ({resortSettings.gcash_name || 'Khare Vaniz Rosal'})
              </li>
              <li className="text-xs leading-relaxed text-resort-sand/75">
                {resortSettings.reservation_policy}
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-white mb-4">Contact</h4>
            <ul className="space-y-3 text-sm text-resort-sand/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 text-resort-sage shrink-0" />
                <span>{resortSettings.resort_address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-resort-sage shrink-0" />
                <span>{resortSettings.resort_phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-resort-sage shrink-0" />
                <span>{resortSettings.resort_email}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-resort-sand/70">
          <p>© {new Date().getFullYear()} {resortSettings.resort_name || 'Carefree Cove Resort'}. All rights reserved.</p>
          <p>Prk. Sawmill 3, Brgy. Bata, Bacolod City</p>
        </div>
      </div>
    </footer>
  );
}
