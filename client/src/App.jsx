import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { apiFetch, getAuthToken, setAuthToken } from './api';
import Login from './pages/Login';
import Overview from './pages/Overview';
import Patients from './pages/Patients';
import Appointments from './pages/Appointments';
import Doctors from './pages/Doctors';
import Insights from './pages/Insights';
import SqlLab from './pages/SqlLab';
import Design from './pages/Design';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'patients', label: 'Patients' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'doctors', label: 'Doctors' },
  { id: 'insights', label: 'Insights' },
  { id: 'sqllab', label: 'SQL Lab' },
  { id: 'design', label: 'Design' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    apiFetch('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        setAuthToken('');
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network errors on logout
    }
    setAuthToken('');
    setUser(null);
    setActiveTab('overview');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-sm text-[#52525B]">
        Checking session...
      </div>
    );
  }

  if (!user) {
    return <Login onAuthenticated={setUser} />;
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#18181B] flex flex-col">
      {/* Top Editorial Navigation */}
      <header className="border-b border-[#E5E2DC] bg-white sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3 shrink-0">
            <span className="font-serif text-2xl tracking-tight text-[#18181B]">
              CareLedger
            </span>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm rounded-[4px] transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0F766E] text-white font-medium'
                      : 'text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden lg:block text-right leading-tight">
              <div className="text-xs font-medium text-[#18181B]">{user.full_name}</div>
              <div className="text-[10px] uppercase tracking-wider text-[#52525B]">{user.role}</div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border border-[#E5E2DC] text-[#52525B] rounded-[4px] hover:border-[#18181B] hover:text-[#18181B] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && <Overview />}
        {activeTab === 'patients' && <Patients />}
        {activeTab === 'appointments' && <Appointments />}
        {activeTab === 'doctors' && <Doctors />}
        {activeTab === 'insights' && <Insights />}
        {activeTab === 'sqllab' && <SqlLab />}
        {activeTab === 'design' && <Design />}
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E5E2DC] bg-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#52525B] gap-2">
          <span>CareLedger · Hospital Analytics &amp; DBMS</span>
          <span className="font-mono">MongoDB Atlas · Express · React</span>
        </div>
      </footer>
    </div>
  );
}
