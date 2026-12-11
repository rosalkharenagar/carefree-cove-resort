import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { adminService } from '../services/adminService';
import { getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resortSettings, setResortSettings] = useState({
    resort_name: 'Carefree Cove Resort',
    resort_tagline: 'Affordable Island-Style Getaways & Gatherings in Bacolod City',
    resort_email: 'kvaniz1234@gmail.com',
    resort_phone: '09649918494',
    resort_address: 'Prk. Sawmill 3, Brgy. Bata, Bacolod City, Negros Occidental, 6100, Philippines',
    social_facebook: 'Carefree Cove Resort',
    social_instagram: 'Carefree Cove Resort',
    check_in_time: '14:00',
    check_out_time: '12:00',
    currency_code: 'PHP',
    currency_symbol: '₱',
    reservation_fee_percent: '30',
    gcash_number: '09649918494',
    gcash_name: 'Khare Vaniz Rosal',
    paymaya_number: '09649918494',
    paymaya_name: 'Khare Vaniz Rosal',
    cash_payment_note:
      'Cash payments are accepted at the resort desk, with a required 30% reservation fee to lock in your dates.',
    reservation_policy:
      'A 30% reservation fee is required to confirm all bookings, including Cash reservations.',
    enable_online_payment_sandbox: 'false',
  });

  const loadSettings = async () => {
    try {
      const res = await adminService.getPublicSettings();
      if (res?.settings) {
        setResortSettings((prev) => ({ ...prev, ...res.settings }));
      }
    } catch (_err) {
      // Keep graceful defaults if API is unreachable
    }
  };

  const refreshUser = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authService.me();
      setUser(res.user);
    } catch (_err) {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    loadSettings();
  }, []);

  const login = async ({ email, password, rememberMe }) => {
    const data = await authService.login({ email, password, rememberMe });
    setStoredToken(data.token, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    setStoredToken(data.token, true);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        resortSettings,
        loadSettings,
        refreshUser,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
