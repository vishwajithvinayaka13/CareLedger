import { useState } from 'react';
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

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#18181B] flex flex-col">
      {/* Top Editorial Navigation */}
      <header className="border-b border-[#E5E2DC] bg-white sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-2xl tracking-tight text-[#18181B]">
              CareLedger
            </span>
            <span className="hidden md:inline text-[11px] uppercase tracking-[0.14em] text-[#52525B]">
              Hospital DBMS &amp; Analytics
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
          <span>CareLedger · MySQL 8 + Express (Raw Parameterized SQL) + React</span>
          <span className="font-mono">10 Tables · 5 Views · 1 Stored Procedure · 3 Triggers</span>
        </div>
      </footer>
    </div>
  );
}
