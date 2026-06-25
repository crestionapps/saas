import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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

interface KpiRecord {
  id: number;
  date: string;
  location: string;
  storeName: string | null;
  nol: number;
  cnp: number;
  rit: number;
  nod: number;
  sales: number;
  metric: number;
  notes: string | null;
}

interface CardsData {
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

interface DailyItem {
  period: string;
  nol: number;
  cnp: number;
  rit: number;
  nod: number;
  sales: number;
  metric: number;
  evaluations: number;
  records: number;
}

interface LocationSummary {
  count: number;
  nol: number;
  cnp: number;
  rit: number;
  nod: number;
  sales: number;
}

interface SummaryData {
  locations: {
    HV: LocationSummary;
    Loja: LocationSummary;
  };
  totals: LocationSummary & { metric: number; evaluations: number };
}

interface MapData {
  hv: { total: number; count: number };
  lojas: { store: string; count: number; total: number }[];
}

function getMonthRange() {
  const now = new Date();
  const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString()
    .split('T')[0];
  return { start, end };
}

export default function Kpi() {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const month = getMonthRange();

  const [filterPeriod, setFilterPeriod] = useState<'month' | 'week' | 'day'>('month');
  const [filterDate, setFilterDate] = useState(today);
  const [filterStart, setFilterStart] = useState(month.start);
  const [filterEnd, setFilterEnd] = useState(month.end);
  const [filterLocation, setFilterLocation] = useState('');
  const [filterStoreName, setFilterStoreName] = useState('');

  const [cards, setCards] = useState<CardsData | null>(null);
  const [daily, setDaily] = useState<DailyItem[]>([]);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [mapData, setMapData] = useState<MapData | null>(null);
  const [records, setRecords] = useState<KpiRecord[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<KpiRecord | null>(null);
  const [form, setForm] = useState({
    date: today,
    location: 'HV',
    storeName: '',
    nol: 0,
    cnp: 0,
    rit: 0,
    nod: 0,
    sales: 0,
    notes: '',
  });

  const dateParams = useCallback(() => {
    const params: Record<string, string> = {};
    if (filterPeriod === 'day') {
      params.startDate = filterDate;
      params.endDate = filterDate;
    } else {
      params.startDate = filterStart;
      params.endDate = filterEnd;
    }
    if (filterLocation) params.location = filterLocation;
    if (filterStoreName) params.storeName = filterStoreName;
    return params;
  }, [filterPeriod, filterDate, filterStart, filterEnd, filterLocation, filterStoreName]);

  const loadData = useCallback(async () => {
    try {
      const params = dateParams();
      const [cardsRes, dailyRes, summaryRes, mapRes, recordsRes] = await Promise.all([
        api.get('/kpi/cards', { params }),
        api.get('/kpi/daily', { params }),
        api.get('/kpi/summary', { params }),
        api.get('/kpi/map', { params }),
        api.get('/kpi', { params }),
      ]);
      setCards(cardsRes.data);
      setDaily(dailyRes.data);
      setSummary(summaryRes.data);
      setMapData(mapRes.data);
      setRecords(recordsRes.data);
    } catch {
      toast.error('Erro ao carregar dados');
    }
  }, [dateParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilterChange = (period: 'month' | 'week' | 'day') => {
    setFilterPeriod(period);
    if (period === 'day') {
      setFilterDate(today);
    } else if (period === 'week') {
      const week = getWeekRange();
      setFilterStart(week.start);
      setFilterEnd(week.end);
    } else {
      setFilterStart(month.start);
      setFilterEnd(month.end);
    }
  };

  const applyFilter = () => {
    if (filterPeriod === 'day') {
      setFilterStart(filterDate);
      setFilterEnd(filterDate);
    }
    loadData();
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      date: today,
      location: 'HV',
      storeName: '',
      nol: 0,
      cnp: 0,
      rit: 0,
      nod: 0,
      sales: 0,
      notes: '',
    });
    setShowForm(true);
  };

  const openEdit = (r: KpiRecord) => {
    setEditing(r);
    setForm({
      date: r.date,
      location: r.location,
      storeName: r.storeName || '',
      nol: Number(r.nol),
      cnp: Number(r.cnp),
      rit: Number(r.rit),
      nod: Number(r.nod),
      sales: Number(r.sales),
      notes: r.notes || '',
    });
    setShowForm(true);
  };

  const calcMetric = (nol: number, cnp: number, rit: number, nod: number, sales: number) => {
    if (sales === 0) return 0;
    return (cnp + rit + nod + sales) / sales;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      ...form,
      storeName: form.location === 'Loja' ? form.storeName : null,
    };
    try {
      if (editing) {
        await api.patch(`/kpi/${editing.id}`, body);
        toast.success('Registo atualizado');
      } else {
        await api.post('/kpi', body);
        toast.success('Registo criado');
      }
      setShowForm(false);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/kpi/${id}`);
      toast.success('Registo removido');
      loadData();
    } catch {
      toast.error('Erro ao remover');
    }
  };

  const exportExcel = () => {
    const data = records.map((r) => ({
      'Data': r.date,
      'Local': r.location,
      'Loja': r.storeName || '-',
      'NOL': Number(r.nol),
      'CNP': Number(r.cnp),
      'RIT': Number(r.rit),
      'NOD': Number(r.nod),
      'Sales': Number(r.sales),
      'Métrica': Number(r.metric),
      'Notas': r.notes || '',
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'KPI');
    XLSX.writeFile(wb, `kpi_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    const rows = records.map((r) => [
      r.date,
      r.location,
      r.storeName || '-',
      String(Number(r.nol)),
      String(Number(r.cnp)),
      String(Number(r.rit)),
      String(Number(r.nod)),
      String(Number(r.sales)),
      Number(r.metric).toFixed(2),
    ]);
    doc.setFontSize(16);
    doc.text('Relatório de Métricas KPI', 14, 20);
    doc.setFontSize(10);
    doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-PT')}`, 14, 28);
    autoTable(doc, {
      startY: 34,
      head: [['Data', 'Local', 'Loja', 'NOL', 'CNP', 'RIT', 'NOD', 'Sales', 'Métrica']],
      body: rows,
      styles: { fontSize: 7 },
      headStyles: { fillColor: [37, 99, 235] },
    });
    doc.save(`kpi_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const metricValue = calcMetric(form.nol, form.cnp, form.rit, form.nod, form.sales);

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center mb-6 gap-2">
        <h1 className="text-2xl font-bold">Métricas KPI</h1>
        <div className="flex gap-2">
          <button
            onClick={exportExcel}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
          >
            Exportar Excel
          </button>
          <button
            onClick={exportPdf}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
          >
            Exportar PDF
          </button>
          <button
            onClick={openCreate}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
          >
            + Novo Registo
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Período</label>
            <div className="flex gap-2">
              {[
                { value: 'month' as const, label: 'Mês' },
                { value: 'week' as const, label: 'Semana' },
                { value: 'day' as const, label: 'Dia' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleFilterChange(opt.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    filterPeriod === opt.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filterPeriod === 'day' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {filterPeriod !== 'day' && (
            <div className="flex flex-col sm:flex-row gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data início</label>
                <input
                  type="date"
                  value={filterStart}
                  onChange={(e) => setFilterStart(e.target.value)}
                  className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data fim</label>
                <input
                  type="date"
                  value={filterEnd}
                  onChange={(e) => setFilterEnd(e.target.value)}
                  className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Local</label>
            <select
              value={filterLocation}
              onChange={(e) => { setFilterLocation(e.target.value); setFilterStoreName(''); }}
              className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos</option>
              <option value="HV">HV</option>
              <option value="Loja">Loja</option>
            </select>
          </div>

          {filterLocation === 'Loja' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loja</label>
              <input
                type="text"
                value={filterStoreName}
                onChange={(e) => setFilterStoreName(e.target.value)}
                placeholder="Nome da loja..."
                className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <button
            onClick={applyFilter}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Aplicar
          </button>
        </div>
      </div>

      {/* Cards */}
      {cards && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-4 border-l-4 border-green-500">
            <div className="text-2xl font-bold">{cards.evaluations}</div>
            <div className="text-xs text-gray-500">Total Avaliações (NOL+SALES+CNP)</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4 border-l-4 border-blue-500">
            <div className="text-2xl font-bold">{cards.totalCnp}</div>
            <div className="text-xs text-gray-500">CNP</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4 border-l-4 border-red-500">
            <div className="text-2xl font-bold">{cards.totalNol}</div>
            <div className="text-xs text-gray-500">NOL</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4 border-l-4 border-orange-500">
            <div className="text-2xl font-bold">{cards.totalNod}</div>
            <div className="text-xs text-gray-500">NOD</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4 border-l-4 border-purple-500">
            <div className="text-2xl font-bold">{cards.totalRit}</div>
            <div className="text-xs text-gray-500">RIT</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4 border-l-4 border-yellow-500">
            <div className="text-2xl font-bold">{cards.totalMetric}</div>
            <div className="text-xs text-gray-500">Métrica</div>
          </div>
        </div>
      )}

      {/* Formulário de Registo */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-4 md:p-8 w-full max-w-[95vw] md:max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">
              {editing ? 'Editar Registo KPI' : 'Novo Registo Diário'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Local</label>
                  <select
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value, storeName: '' })
                    }
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="HV">HV</option>
                    <option value="Loja">Loja</option>
                  </select>
                </div>
                {form.location === 'Loja' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome da Loja
                    </label>
                    <input
                      type="text"
                      value={form.storeName}
                      onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">NOL</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.nol}
                    onChange={(e) =>
                      setForm({ ...form, nol: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CNP</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.cnp}
                    onChange={(e) =>
                      setForm({ ...form, cnp: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">RIT</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.rit}
                    onChange={(e) =>
                      setForm({ ...form, rit: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">NOD</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.nod}
                    onChange={(e) =>
                      setForm({ ...form, nod: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SALES</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.sales}
                    onChange={(e) =>
                      setForm({ ...form, sales: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Métrica</label>
                  <div className="px-4 py-2 border rounded-lg bg-gray-50 text-gray-700 font-medium">
                    {metricValue.toFixed(2)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mapa de Registos */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Mapa de Registos</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border rounded-xl p-4 bg-green-50">
            <h3 className="font-medium text-green-800 mb-2">HV (Visita Domiciliária)</h3>
            <div className="text-3xl font-bold text-green-700">
              {mapData?.hv.count || 0}
            </div>
            <div className="text-sm text-green-600">
              Total avaliações: {mapData?.hv.total || 0}
            </div>
          </div>
          <div className="space-y-3">
            <h3 className="font-medium text-yellow-800 mb-2">Lojas</h3>
            {mapData?.lojas.length ? (
              mapData.lojas.map((l) => (
                <div key={l.store} className="border rounded-xl p-4 bg-yellow-50">
                  <div className="font-medium text-yellow-800">{l.store}</div>
                  <div className="flex gap-4 mt-1">
                    <span className="text-sm text-yellow-700">
                      Registos: {l.count}
                    </span>
                    <span className="text-sm text-yellow-700">
                      Total: {l.total}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-sm">Nenhum registo em lojas</p>
            )}
          </div>
        </div>
      </div>

      {/* Tabela Volume KPI por Dia/Período */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">
          Volume KPI por {filterPeriod === 'day' ? 'Dia' : filterPeriod === 'week' ? 'Semana' : 'Mês'}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-3 py-2 font-medium text-gray-500">
                  {filterPeriod === 'day' ? 'Dia' : filterPeriod === 'week' ? 'Semana' : 'Mês'}
                </th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">NOL</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">CNP</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">RIT</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">NOD</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">Sales</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">Métrica</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">Avaliações</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">Registos</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {daily.map((item) => (
                <tr key={item.period} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{item.period}</td>
                  <td className="px-3 py-2 text-right">{item.nol}</td>
                  <td className="px-3 py-2 text-right">{item.cnp}</td>
                  <td className="px-3 py-2 text-right">{item.rit}</td>
                  <td className="px-3 py-2 text-right">{item.nod}</td>
                  <td className="px-3 py-2 text-right">{item.sales}</td>
                  <td className="px-3 py-2 text-right font-medium">{item.metric}</td>
                  <td className="px-3 py-2 text-right">{item.evaluations}</td>
                  <td className="px-3 py-2 text-right text-gray-500">{item.records}</td>
                </tr>
              ))}
              {daily.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-gray-500">
                    Nenhum dado encontrado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabela de Resumo do Mês */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Resumo por Local</h2>
        {summary && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-3 py-2 font-medium text-gray-500">Local</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-500">Registos</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-500">NOL</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-500">CNP</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-500">RIT</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-500">NOD</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-500">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(['HV', 'Loja'] as const).map((loc) => (
                  <tr key={loc} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{loc}</td>
                    <td className="px-3 py-2 text-right">
                      {summary.locations[loc].count}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {summary.locations[loc].nol}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {summary.locations[loc].cnp}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {summary.locations[loc].rit}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {summary.locations[loc].nod}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {summary.locations[loc].sales}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-100 font-semibold">
                  <td className="px-3 py-2">Total</td>
                  <td className="px-3 py-2 text-right">{summary.totals.count}</td>
                  <td className="px-3 py-2 text-right">{summary.totals.nol}</td>
                  <td className="px-3 py-2 text-right">{summary.totals.cnp}</td>
                  <td className="px-3 py-2 text-right">{summary.totals.rit}</td>
                  <td className="px-3 py-2 text-right">{summary.totals.nod}</td>
                  <td className="px-3 py-2 text-right">{summary.totals.sales}</td>
                </tr>
                <tr className="bg-blue-50 font-semibold">
                  <td className="px-3 py-2" colSpan={2}>
                    Métrica Total: {summary.totals.metric}
                  </td>
                  <td className="px-3 py-2" colSpan={3}>
                    Avaliações: {summary.totals.evaluations}
                  </td>
                  <td className="px-3 py-2" colSpan={2}>
                    Média Métrica: {cards?.avgMetric || 0}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tabela de Registos (editáveis) */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Registos</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-3 py-2 font-medium text-gray-500">Data</th>
                <th className="text-left px-3 py-2 font-medium text-gray-500">Local</th>
                <th className="text-left px-3 py-2 font-medium text-gray-500">Loja</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">NOL</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">CNP</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">RIT</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">NOD</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">Sales</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">Métrica</th>
                <th className="text-right px-3 py-2 font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2">{r.date}</td>
                  <td className="px-3 py-2">{r.location}</td>
                  <td className="px-3 py-2 text-gray-500">{r.storeName || '-'}</td>
                  <td className="px-3 py-2 text-right">{Number(r.nol)}</td>
                  <td className="px-3 py-2 text-right">{Number(r.cnp)}</td>
                  <td className="px-3 py-2 text-right">{Number(r.rit)}</td>
                  <td className="px-3 py-2 text-right">{Number(r.nod)}</td>
                  <td className="px-3 py-2 text-right">{Number(r.sales)}</td>
                  <td className="px-3 py-2 text-right font-medium">{Number(r.metric).toFixed(2)}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <button
                      onClick={() => openEdit(r)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-3 py-8 text-center text-gray-500">
                    Nenhum registo encontrado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
