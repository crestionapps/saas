import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid,
} from 'recharts';

type Period = '' | 'day' | 'week' | 'month';

interface AdaptStats {
  count: number;
  totalSemConsolidacao: number;
  totalComConsolidacao: number;
  totalSemIva: number;
}

interface KpiCards {
  totalRecords: number;
  totalNol: number;
  totalCnp: number;
  totalRit: number;
  totalNod: number;
  totalSales: number;
  totalMetric: number;
  avgMetric: number;
  evaluations: number;
}

interface DailyVolume {
  periodKey: string;
  nol: number;
  cnp: number;
  rit: number;
  nod: number;
  sales: number;
  metric: number;
}

const periods: { key: Period; label: string }[] = [
  { key: '', label: 'Desde Sempre' },
  { key: 'month', label: 'Mês' },
  { key: 'week', label: 'Semana' },
  { key: 'day', label: 'Dia' },
];

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>('');
  const [adaptStats, setAdaptStats] = useState<AdaptStats | null>(null);
  const [devoStats, setDevoStats] = useState<AdaptStats | null>(null);
  const [kpiCards, setKpiCards] = useState<KpiCards | null>(null);
  const [dailyVolume, setDailyVolume] = useState<DailyVolume[]>([]);

  const buildParams = useCallback(() => {
    if (!period) return {};
    if (period === 'day') {
      const today = new Date().toISOString().split('T')[0];
      return { startDate: today, endDate: today };
    }
    return { period };
  }, [period]);

  useEffect(() => {
    const params = buildParams();

    api.get('/adaptations/stats', { params }).then(r => setAdaptStats(r.data));
    api.get('/devolucoes/stats', { params }).then(r => setDevoStats(r.data));
    api.get('/kpi/cards', { params }).then(r => setKpiCards(r.data));

    const volParams = period === 'day' ? { period: 'day' as const, ...buildParams() } : { period: period || ('month' as const), ...buildParams() };
    api.get('/kpi/daily', { params: volParams }).then(r => setDailyVolume(r.data));
  }, [period, buildParams]);

  const formatEuro = (v: number) => `€${v.toFixed(2)}`;

  const card = (label: string, value: string, color: string) => (
    <div className="bg-white rounded-xl shadow p-6 flex flex-col">
      <span className="text-sm text-gray-500 mb-1">{label}</span>
      <span className={`text-2xl font-bold ${color}`}>{value}</span>
    </div>
  );

  const kpiLabel: Record<string, { label: string; color: string }> = {
    totalNol: { label: 'NOL', color: 'text-blue-600' },
    totalCnp: { label: 'CNP', color: 'text-green-600' },
    totalRit: { label: 'RIT', color: 'text-purple-600' },
    totalNod: { label: 'NOD', color: 'text-orange-600' },
    totalSales: { label: 'Vendas', color: 'text-teal-600' },
    evaluations: { label: 'Avaliações', color: 'text-pink-600' },
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          {periods.map(p => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                period === p.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 border hover:bg-gray-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {card('Adaptações (Qtd)', adaptStats ? String(adaptStats.count) : '—', 'text-blue-600')}
        {card('Adaptações (Valor)', adaptStats ? formatEuro(adaptStats.totalComConsolidacao) : '—', 'text-blue-600')}
        {card('Devoluções (Qtd)', devoStats ? String(devoStats.count) : '—', 'text-red-600')}
        {card('Devoluções (Valor)', devoStats ? formatEuro(devoStats.totalComConsolidacao) : '—', 'text-red-600')}
      </div>

      {kpiCards && (
        <div className="bg-white rounded-xl shadow p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Métricas KPI</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {Object.entries(kpiLabel).map(([key, val]) => (
              <div key={key} className="text-center">
                <div className={`text-2xl font-bold ${val.color}`}>
                  {key === 'evaluations' || key === 'totalNol' || key === 'totalSales'
                    ? String((kpiCards as any)[key])
                    : String((kpiCards as any)[key])}
                </div>
                <div className="text-xs text-gray-500 mt-1">{val.label}</div>
              </div>
            ))}
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">{kpiCards.totalMetric}</div>
              <div className="text-xs text-gray-500 mt-1">Métrica Total</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Volume KPI</h2>
          {dailyVolume.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={dailyVolume}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="periodKey" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={50} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="sales" stroke="#0d9488" name="Vendas" strokeWidth={2} />
                <Line type="monotone" dataKey="cnp" stroke="#7c3aed" name="CNP" strokeWidth={2} />
                <Line type="monotone" dataKey="rit" stroke="#f59e0b" name="RIT" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-12">Sem dados KPI</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Adaptações vs Devoluções</h2>
          {adaptStats && devoStats ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={[
                { name: 'Quantidade', Adaptações: adaptStats.count, Devoluções: devoStats.count },
                { name: 'Valor (€)', Adaptações: adaptStats.totalComConsolidacao, Devoluções: devoStats.totalComConsolidacao },
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="Adaptações" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Devoluções" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-12">Sem dados</p>
          )}
        </div>
      </div>
    </div>
  );
}
