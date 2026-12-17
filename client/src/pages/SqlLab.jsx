import { useEffect, useState } from 'react';
import { Code2, ChevronDown, ChevronUp } from 'lucide-react';
import { apiFetch } from '../api';

export default function SqlLab() {
  const [insights, setInsights] = useState([]);
  const [openSql, setOpenSql] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/insights')
      .then((res) => {
        setInsights(res.insights);
        // Open the first query's SQL by default for viva demo
        if (res.insights[0]) {
          setOpenSql({ [res.insights[0].id]: true });
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const toggleSql = (id) => {
    setOpenSql((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) {
    return <div className="py-16 text-sm text-[#52525B]">Loading SQL Lab queries...</div>;
  }
  if (error) {
    return (
      <div className="border border-[#991B1B]/30 bg-white p-4 rounded-[4px] text-sm text-[#991B1B]">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E5E2DC] pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#0F766E] font-medium">
            DBMS Viva Inspection Mode
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#18181B] mt-1">
            SQL Lab &amp; Query Inspector
          </h1>
        </div>
        <p className="text-xs text-[#52525B]">
          Toggle &ldquo;Show SQL&rdquo; on any insight to inspect the exact parameterized MySQL 8 query
        </p>
      </div>

      <div className="space-y-4">
        {insights.map((item, idx) => {
          const isOpen = !!openSql[item.id];
          const columns = item.data.length > 0 ? Object.keys(item.data[0]) : [];
          const previewRows = item.data.slice(0, 6);

          return (
            <div
              key={item.id}
              className="bg-white border border-[#E5E2DC] rounded-[4px] p-5 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-[#52525B]">
                      Q{String(idx + 1).padStart(2, '0')}
                    </span>
                    <h2 className="text-xl font-serif text-[#18181B]">{item.title}</h2>
                    <span className="text-[11px] font-mono px-2 py-0.5 border border-[#0F766E]/40 text-[#0F766E] bg-[#FAF8F5] rounded-[4px]">
                      {item.concept}
                    </span>
                  </div>
                  <p className="text-xs text-[#52525B] mt-1">{item.description}</p>
                </div>

                <button
                  onClick={() => toggleSql(item.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#18181B] text-[#18181B] rounded-[4px] hover:bg-[#18181B] hover:text-white transition-colors shrink-0 self-start md:self-auto"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {isOpen ? 'Hide SQL' : 'Show SQL'}
                  {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {isOpen && (
                <pre className="bg-[#FAF8F5] border border-[#E5E2DC] rounded-[4px] p-4 text-xs font-mono text-[#18181B] overflow-x-auto leading-relaxed">
                  {item.sql}
                </pre>
              )}

              {/* Live Result Preview */}
              {previewRows.length > 0 && (
                <div className="overflow-x-auto border border-[#E5E2DC] rounded-[4px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FAF8F5] border-b border-[#E5E2DC] text-[#52525B] font-mono">
                        {columns.map((col) => (
                          <th key={col} className="py-2 px-3 font-medium whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E2DC]">
                      {previewRows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {columns.map((col) => (
                            <td key={col} className="py-2 px-3 whitespace-nowrap text-[#18181B]">
                              {row[col] === null ? 'NULL' : String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
