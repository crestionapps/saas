import { useEffect, useState } from 'react';
import api from '../services/api';

interface Stats {
  totalClients: number;
  totalProducts: number;
  totalDeals: number;
  totalRevenue: number;
  dealsByStage: { stage: string; count: number }[];
}

const stageLabels: Record<string, string> = {
  lead: 'Lead',
  qualified: 'Qualificado',
  proposal: 'Proposta',
  negotiation: 'Negociação',
  won: 'Ganho',
  lost: 'Perdido',
};

const stageColors: Record<string, string> = {
  lead: 'bg-gray-200 text-gray-800',
  qualified: 'bg-blue-100 text-blue-800',
  proposal: 'bg-yellow-100 text-yellow-800',
  negotiation: 'bg-purple-100 text-purple-800',
  won: 'bg-green-100 text-green-800',
  lost: 'bg-red-100 text-red-800',
};

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => setStats(data));
  }, []);

  if (!stats) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const cards = [
    { label: 'Clientes', value: stats.totalClients, color: 'bg-blue-500' },
    { label: 'Produtos', value: stats.totalProducts, color: 'bg-green-500' },
    { label: 'Negócios', value: stats.totalDeals, color: 'bg-purple-500' },
    {
      label: 'Receita (€)',
      value: Number(stats.totalRevenue).toLocaleString(),
      color: 'bg-yellow-500',
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow p-6">
            <div className={`w-12 h-12 ${card.color} rounded-lg mb-4`} />
            <div className="text-2xl font-bold">{card.value}</div>
            <div className="text-gray-500 text-sm">{card.label}</div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Negócios por Estágio</h2>
        <div className="space-y-3">
          {stats.dealsByStage.map((item) => (
            <div key={item.stage} className="flex items-center gap-4">
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${
                  stageColors[item.stage]
                }`}
              >
                {stageLabels[item.stage] || item.stage}
              </span>
              <div className="flex-1 bg-gray-100 rounded-full h-4">
                <div
                  className="bg-blue-500 h-4 rounded-full transition-all"
                  style={{
                    width: `${
                      stats.totalDeals
                        ? (item.count / stats.totalDeals) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <span className="text-sm font-medium text-gray-600 w-8 text-right">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
