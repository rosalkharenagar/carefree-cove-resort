import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import Modal from '../../components/common/Modal';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(1);
  const [resetFeedback, setResetFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedUser = await login({ email, password, rememberMe });
      const fromPath = location.state?.from?.pathname;

      if (loggedUser.role === 'admin') {
        navigate(fromPath?.startsWith('/admin') ? fromPath : '/admin', { replace: true });
      } else if (loggedUser.role === 'secretary') {
        navigate(fromPath?.startsWith('/secretary') ? fromPath : '/secretary', { replace: true });
      } else {
        navigate(fromPath?.startsWith('/dashboard') ? fromPath : '/dashboard', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setResetFeedback('');
    try {
      const res = await authService.forgotPassword(resetEmail);
      setResetFeedback(
        res.devResetToken
          ? `Reset token (dev mode): ${res.devResetToken}`
          : res.message
      );
      if (res.devResetToken) setResetToken(res.devResetToken);
      setResetStep(2);
    } catch (err) {
      setResetFeedback(getErrorMessage(err));
    }
  };

  const handleCompleteReset = async (e) => {
    e.preventDefault();
    try {
      const res = await authService.resetPassword({ token: resetToken, newPassword });
      setResetFeedback(res.message);
      setTimeout(() => {
        setForgotOpen(false);
        setResetStep(1);
      }, 1500);
    } catch (err) {
      setResetFeedback(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card-resort p-8 shadow-soft space-y-6">
        <div className="text-center space-y-1">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-resort-beige text-resort-darkgreen">
            <LogIn className="h-5 w-5" />
          </span>
          <h1 className="text-3xl font-semibold text-resort-darkgreen pt-2">Sign In</h1>
          <p className="text-sm text-resort-muted">Carefree Cove Resort Account Portal</p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="input-resort"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-resort-darkgreen">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-resort"
              required
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-resort-charcoal cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-resort-sand text-resort-darkgreen focus:ring-resort-softgreen"
              />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="font-semibold text-resort-softgreen hover:text-resort-darkgreen"
            >
              Forgot password?
            </button>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-resort-muted">
          New guest?{' '}
          <Link to="/register" className="font-semibold text-resort-darkgreen hover:underline">
            Create Customer Account
          </Link>
        </p>
      </div>

      <Modal isOpen={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Password" maxWidth="max-w-md">
        {resetStep === 1 ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <p className="text-sm text-resort-muted">
              Enter your account email address to generate a password reset token.
            </p>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="Email address"
              className="input-resort"
              required
            />
            {resetFeedback && <p className="text-xs text-resort-darkgreen">{resetFeedback}</p>}
            <button type="submit" className="btn-primary w-full">
              <KeyRound className="h-4 w-4" /> Send Reset Token
            </button>
          </form>
        ) : (
          <form onSubmit={handleCompleteReset} className="space-y-4">
            {resetFeedback && (
              <div className="rounded-xl bg-resort-beige p-3 text-xs break-all text-resort-darkgreen">
                {resetFeedback}
              </div>
            )}
            <input
              type="text"
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              placeholder="Reset token"
              className="input-resort"
              required
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="input-resort"
              required
            />
            <button type="submit" className="btn-primary w-full">
              Update Password
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
