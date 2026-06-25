import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

interface ReportItem {
  period: string;
  count: number;
}

interface ReportData {
  total: number;
  period: string;
  data: ReportItem[];
}

export default function LeadReport() {
  const navigate = useNavigate();
  const [report, setReport] = useState<ReportData | null>(null);
  const [period, setPeriod] = useState('month');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadReport = async () => {
    const params: any = { period };
    if (search) params.search = search;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    const { data } = await api.get('/leads/report', { params });
    setReport(data);
  };

  useEffect(() => {
    loadReport();
  }, [period]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadReport();
  };

  const maxCount = report?.data?.length
    ? Math.max(...report.data.map((d) => d.count))
    : 0;

  const formatLabel = (key: string) => {
    if (period === 'month') {
      const [y, m] = key.split('-');
      const months = [
        'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
        'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
      ];
      return `${months[parseInt(m) - 1]} ${y}`;
    }
    if (period === 'week') {
      return `Sem ${key.slice(-5)}`;
    }
    return key;
  };

  return (
    <div>
      <button
        onClick={() => navigate('/leads')}
        className="text-gray-500 hover:text-gray-700 mb-4 inline-block"
      >
        &larr; Voltar
      </button>

      <h1 className="text-2xl font-bold mb-6">Relatório de Clientes Prováveis</h1>

      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Período</label>
              <div className="flex gap-2">
                {[
                  { value: 'month', label: 'Mês' },
                  { value: 'week', label: 'Semana' },
                  { value: 'year', label: 'Ano' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPeriod(opt.value)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${
                      period === opt.value
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome ou ID</label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar..."
                className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data início</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data fim</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Filtrar
            </button>
          </div>
        </form>
      </div>

      {report && (
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold">Total: {report.total} clientes</h2>
          </div>

          <div className="space-y-3">
            {report.data.map((item) => (
              <div key={item.period} className="flex items-center gap-4">
                <span className="w-24 text-sm font-medium text-gray-600 text-right">
                  {formatLabel(item.period)}
                </span>
                <div className="flex-1 bg-gray-100 rounded-full h-8">
                  <div
                    className="bg-blue-500 h-8 rounded-full flex items-center justify-end px-3 transition-all"
                    style={{
                      width: maxCount > 0 ? `${(item.count / maxCount) * 100}%` : '0%',
                      minWidth: item.count > 0 ? '40px' : '0%',
                    }}
                  >
                    <span className="text-white text-sm font-medium">{item.count}</span>
                  </div>
                </div>
              </div>
            ))}
            {report.data.length === 0 && (
              <p className="text-gray-500 text-center py-8">Nenhum dado encontrado</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
