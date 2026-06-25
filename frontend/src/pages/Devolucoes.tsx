import { useEffect, useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

function getWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.getFullYear(), now.getMonth(), diff);
  const saturday = new Date(now.getFullYear(), now.getMonth(), diff + 5);
  return {
    start: monday.toISOString().split('T')[0],
    end: saturday.toISOString().split('T')[0],
  };
}

interface Devolucao {
  id: number;
  originalAdaptationId: number;
  clientId: string;
  clientName: string;
  location: string;
  storeName: string | null;
  productId: number;
  product: { id: number; name: string };
  priceType: string;
  paymentMethod: string;
  financeira: string | null;
  deviceValue: number;
  discount: number;
  totalValue: number;
  totalWithConsolidation: number;
  consolidation: boolean;
  consolidationValue: number | null;
  notes: string | null;
  createdAt: string;
}

interface Adaptation {
  id: number;
  clientId: string;
  clientName: string;
  location: string;
  storeName: string | null;
  productId: number;
  product: { id: number; name: string };
  priceType: string;
  paymentMethod: string;
  financeira: string | null;
  installments: number;
  installmentValue: number;
  paymentDay: number;
  financed: boolean;
  consolidation: boolean;
  consolidationValue: number | null;
  deviceValue: number;
  discount: number;
  totalValue: number;
  totalWithConsolidation: number;
  notes: string | null;
  motivo: string;
}

interface Stats {
  count: number;
  totalSemConsolidacao: number;
  totalComConsolidacao: number;
  totalSemIva: number;
}

export default function Devolucoes() {
  const [devolucoes, setDevolucoes] = useState<Devolucao[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [adaptSearch, setAdaptSearch] = useState('');
  const [adaptResults, setAdaptResults] = useState<Adaptation[]>([]);
  const [searching, setSearching] = useState(false);
  const [creating, setCreating] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [filters, setFilters] = useState({
    period: 'month' as 'week' | 'month' | 'year',
    startDate: '',
    endDate: '',
    search: '',
  });

  const buildParams = () => {
    const params: Record<string, string> = {};
    if (filters.period) params.period = filters.period;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.search) params.search = filters.search;
    if (filters.startDate || filters.endDate) {
      delete params.period;
    }
    return params;
  };

  const loadDevolucoes = async () => {
    const { data } = await api.get('/devolucoes', { params: buildParams() });
    setDevolucoes(data);
  };

  const loadStats = async () => {
    const params = buildParams();
    const statsParams: Record<string, string> = {};
    if (params.period) statsParams.period = params.period;
    if (params.startDate) statsParams.startDate = params.startDate;
    if (params.endDate) statsParams.endDate = params.endDate;
    if (!params.startDate && !params.endDate && !params.period) {
      statsParams.period = 'month';
    }
    const { data } = await api.get('/devolucoes/stats', { params: statsParams });
    setStats(data);
  };

  useEffect(() => {
    loadDevolucoes();
    loadStats();
  }, [filters]);

  useEffect(() => {
    if (!showCreateModal) {
      setAdaptSearch('');
      setAdaptResults([]);
      setMotivo('');
    }
  }, [showCreateModal]);

  const searchAdaptations = async () => {
    if (!adaptSearch.trim()) return;
    setSearching(true);
    try {
      const { data } = await api.get('/adaptations', { params: { search: adaptSearch } });
      setAdaptResults(data);
    } catch {
      toast.error('Erro ao pesquisar adaptações');
    } finally {
      setSearching(false);
    }
  };

  const createDevolucao = async (adapt: Adaptation) => {
    if (creating) return;
    if (!motivo.trim()) {
      toast.error('Indique o motivo da devolução');
      setCreating(false);
      return;
    }
    setCreating(true);
    try {
      await api.post('/devolucoes', {
        motivo: motivo.trim(),
        originalAdaptationId: adapt.id,
        clientId: adapt.clientId,
        clientName: adapt.clientName,
        location: adapt.location,
        storeName: adapt.storeName,
        productId: adapt.productId,
        priceType: adapt.priceType,
        paymentMethod: adapt.paymentMethod,
        financeira: adapt.financeira,
        installments: adapt.installments,
        installmentValue: Number(adapt.installmentValue),
        paymentDay: adapt.paymentDay,
        financed: adapt.financed,
        consolidation: adapt.consolidation,
        consolidationValue: Number(adapt.consolidationValue),
        deviceValue: Number(adapt.deviceValue),
        discount: Number(adapt.discount),
        totalValue: Number(adapt.totalValue),
        totalWithConsolidation: Number(adapt.totalWithConsolidation),
        notes: adapt.notes,
      });
      toast.success('Devolução criada');
      setShowCreateModal(false);
      loadDevolucoes();
      loadStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao criar devolução');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/devolucoes/${id}`);
      toast.success('Devolução removida');
      loadDevolucoes();
      loadStats();
    } catch {
      toast.error('Erro ao remover');
    }
  };

  const cards = [
    {
      label: 'Nº Devoluções',
      value: stats?.count ?? 0,
      color: 'bg-red-500',
    },
    {
      label: 'Total s/ Consolidação (€)',
      value: (stats?.totalSemConsolidacao ?? 0).toFixed(2),
      color: 'bg-orange-500',
    },
    {
      label: 'Total c/ Consolidação (€)',
      value: (stats?.totalComConsolidacao ?? 0).toFixed(2),
      color: 'bg-yellow-500',
    },
    {
      label: 'Total s/ IVA 6% (€)',
      value: (stats?.totalSemIva ?? 0).toFixed(2),
      color: 'bg-gray-500',
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Devoluções</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
        >
          + Nova Devolução
        </button>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow p-4">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${card.color}`} />
              <span className="text-sm text-gray-500">{card.label}</span>
            </div>
            <div className="text-2xl font-bold mt-2">{card.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow p-4 mb-6">
        <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-end">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Período</label>
            <div className="flex gap-1">
              {[
                { value: 'week', label: 'Semana' },
                { value: 'month', label: 'Mês' },
                { value: 'year', label: 'Ano' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const period = opt.value as 'week' | 'month' | 'year';
                    const week = getWeekRange();
                    setFilters((prev) => ({
                      ...prev,
                      period,
                      startDate: period === 'week' ? week.start : '',
                      endDate: period === 'week' ? week.end : '',
                    }));
                  }}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                    filters.period === opt.value && !filters.startDate
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Data início</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, startDate: e.target.value, period: '' as any }))
              }
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Data fim</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, endDate: e.target.value, period: '' as any }))
              }
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Cliente/ID</label>
            <input
              type="text"
              placeholder="Pesquisar..."
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500 w-40"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Cliente</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Produto</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Adaptação Origem</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Motivo</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Local</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Total</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Data</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {devolucoes.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className="font-medium">{d.clientName}</div>
                    <div className="text-xs text-gray-400">ID: {d.clientId}</div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {d.product?.name || `ID: ${d.productId}`}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-500">
                    #{d.originalAdaptationId}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600 max-w-[200px] truncate" title={d.motivo}>
                    {d.motivo}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {d.location}
                    {d.storeName && <span className="text-xs text-gray-400 ml-1">({d.storeName})</span>}
                  </td>
                  <td className="px-4 py-4 font-medium text-red-600">
                    -€{Number(d.totalWithConsolidation).toFixed(2)}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-500">
                    {new Date(d.createdAt).toLocaleDateString('pt-PT')}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <button
                      onClick={() => handleDelete(d.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
              {devolucoes.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                    Nenhuma devolução encontrada
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-4 md:p-8 w-full max-w-[95vw] md:max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">Nova Devolução</h2>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Motivo da Devolução <span className="text-red-500">*</span>
              </label>
              <textarea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Descreva o motivo da devolução..."
                className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-red-500"
                rows={3}
                required
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pesquisar adaptação por nome ou ID do cliente
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={adaptSearch}
                  onChange={(e) => setAdaptSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && searchAdaptations()}
                  placeholder="Nome ou ID do cliente..."
                  className="flex-1 px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-red-500"
                />
                <button
                  onClick={searchAdaptations}
                  disabled={searching}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {searching ? 'A pesquisar...' : 'Pesquisar'}
                </button>
              </div>
            </div>

            {adaptResults.length > 0 && (
              <div className="space-y-2 mb-4">
                <h3 className="text-sm font-medium text-gray-500">
                  {adaptResults.length} adaptação(ões) encontrada(s) — clique para criar devolução:
                </h3>
                {adaptResults.map((adapt) => (
                  <button
                    key={adapt.id}
                    type="button"
                    onClick={() => createDevolucao(adapt)}
                    disabled={creating}
                    className="w-full text-left bg-gray-50 hover:bg-red-50 border rounded-lg p-4 transition-colors disabled:opacity-50"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-medium">{adapt.clientName}</span>
                        <span className="text-xs text-gray-400 ml-2">ID: {adapt.clientId}</span>
                        <span className="text-xs text-gray-400 ml-2">#Adaptação {adapt.id}</span>
                      </div>
                      <span className="text-sm text-red-600 font-medium">
                        €{Number(adapt.totalWithConsolidation).toFixed(2)}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {adapt.product?.name} — {adapt.location}
                      {adapt.storeName && ` (${adapt.storeName})`}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {adaptSearch && !searching && adaptResults.length === 0 && (
              <p className="text-gray-500 text-center py-4">Nenhuma adaptação encontrada</p>
            )}

            <div className="flex gap-3 justify-end pt-4 border-t">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
