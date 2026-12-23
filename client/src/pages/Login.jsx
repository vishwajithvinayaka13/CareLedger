import { useState } from 'react';
import { apiFetch, setAuthToken } from '../api';

export default function Login({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Staff');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { full_name: fullName, email, password, role };
      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-1">
          <h1 className="font-serif text-4xl text-[#18181B]">CareLedger</h1>
          <p className="text-xs uppercase tracking-[0.14em] text-[#52525B]">
            Hospital Analytics &amp; DBMS Portal
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white border border-[#E5E2DC] rounded-[4px] p-6 sm:p-8 space-y-5">
          {/* Mode Switch */}
          <div className="grid grid-cols-2 border border-[#E5E2DC] rounded-[4px] p-0.5 bg-[#FAF8F5]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-medium rounded-[4px] transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#18181B] border border-[#E5E2DC]'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-xs font-medium rounded-[4px] transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#18181B] border border-[#E5E2DC]'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="border border-[#991B1B]/40 bg-[#FAF8F5] px-3 py-2 rounded-[4px] text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Ananya Sharma"
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@careledger.in"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter password'}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#52525B] mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] focus:outline-none focus:border-[#0F766E]"
                >
                  <option value="Staff">Staff</option>
                  <option value="Receptionist">Receptionist</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-medium bg-[#0F766E] text-white rounded-[4px] hover:bg-[#0D625B] transition-colors disabled:opacity-50"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                ? 'Sign In'
                : 'Register & Continue'}
            </button>
          </form>

          {/* Demo Accounts (for DBMS Viva) */}
          <div className="pt-4 border-t border-[#E5E2DC] space-y-2">
            <p className="text-[11px] uppercase tracking-wider text-[#52525B]">
              Demo Credentials (MongoDB users collection)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin@careledger.in', 'admin123')}
                className="text-left px-2.5 py-2 border border-[#E5E2DC] rounded-[4px] bg-[#FAF8F5] hover:border-[#0F766E] transition-colors"
              >
                <div className="text-xs font-medium text-[#18181B]">Admin</div>
                <div className="text-[10px] font-mono text-[#52525B]">admin@careledger.in</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('reception@careledger.in', 'staff123')}
                className="text-left px-2.5 py-2 border border-[#E5E2DC] rounded-[4px] bg-[#FAF8F5] hover:border-[#0F766E] transition-colors"
              >
                <div className="text-xs font-medium text-[#18181B]">Receptionist</div>
                <div className="text-[10px] font-mono text-[#52525B]">reception@careledger.in</div>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-[#52525B]">
          Authenticated via salted <span className="font-mono">scrypt</span> hashes &amp; DB-backed{' '}
          <span className="font-mono">sessions</span> collection
        </p>
      </div>
    </div>
  );
}
