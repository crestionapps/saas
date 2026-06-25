import { useEffect, useState } from 'react';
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

interface Adaptation {
  id: number;
  type: 'SFI' | 'ORDER';
  sfiDate: string | null;
  orderDate: string | null;
  fittingDate: string | null;
  clientId: string;
  clientName: string;
  location: 'HV' | 'Loja';
  storeName: string | null;
  productId: number;
  product: { id: number; name: string; bilateralPrice: number; monoauralPrice: number };
  priceType: 'BILATERAL' | 'MONOAURAL';
  paymentMethod: 'PP' | 'DPA' | 'DPA_AA';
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
  completed: boolean;
  returned: boolean;
  completionDate: string | null;
  notes: string | null;
  createdAt: string;
}

interface Product {
  id: number;
  name: string;
  bilateralPrice: number;
  monoauralPrice: number;
}

interface Stats {
  count: number;
  totalSemConsolidacao: number;
  totalComConsolidacao: number;
  totalSemIva: number;
}

export default function Adaptations() {
  const [adaptations, setAdaptations] = useState<Adaptation[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Adaptation | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const [filters, setFilters] = useState({
    search: '',
    period: 'month' as 'week' | 'month' | 'year',
    startDate: '',
    endDate: '',
    completed: '',
    financed: '',
    financeira: '',
    location: '',
  });

  const emptyForm = {
    type: 'SFI' as 'SFI' | 'ORDER',
    sfiDate: '',
    orderDate: '',
    fittingDate: '',
    clientId: '',
    clientName: '',
    location: 'HV' as 'HV' | 'Loja',
    storeName: '',
    productId: 0,
    paymentMethod: 'PP' as 'PP' | 'DPA' | 'DPA_AA',
    priceType: 'BILATERAL' as 'BILATERAL' | 'MONOAURAL',
    financeira: '' as string,
    installments: 0,
    installmentValue: 0,
    paymentDay: 1,
    financed: false,
    consolidation: false,
    consolidationValue: 0,
    deviceValue: 0,
    discount: 0,
    completed: false,
    completionDate: '',
    notes: '',
  };

  const [form, setForm] = useState(emptyForm);
  const [rawValues, setRawValues] = useState<Record<string, string>>({});

  const initRaw = (field: string, value: number) => {
    setRawValues((prev) => ({ ...prev, [field]: value.toFixed(2) }));
  };

  const updateRaw = (field: string, raw: string) => {
    setRawValues((prev) => ({ ...prev, [field]: raw }));
  };

  const commitRaw = (field: string) => {
    const raw = rawValues[field];
    if (raw !== undefined) {
      const num = parseFloat(raw.replace(',', '.'));
      const clean = isNaN(num) ? 0 : parseFloat(num.toFixed(2));
      setForm((prev) => ({ ...prev, [field]: clean }));
      setRawValues((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const buildParams = () => {
    const params: Record<string, string> = {};
    if (filters.search) params.search = filters.search;
    if (filters.period) params.period = filters.period;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.completed) params.completed = filters.completed;
    if (filters.financed) params.financed = filters.financed;
    if (filters.financeira) params.financeira = filters.financeira;
    if (filters.location) params.location = filters.location;
    // Only send period if no custom dates
    if (filters.startDate || filters.endDate) {
      delete params.period;
    }
    return params;
  };

  const loadAdaptations = async () => {
    try {
      const params = buildParams();
      const { data } = await api.get('/adaptations', { params });
      setAdaptations(data);
    } catch {
      // ignore
    }
  };

  const loadStats = async () => {
    try {
      const params = buildParams();
      const statsParams: Record<string, string> = {};
      if (params.period) statsParams.period = params.period;
      if (params.startDate) statsParams.startDate = params.startDate;
      if (params.endDate) statsParams.endDate = params.endDate;
      if (!params.startDate && !params.endDate && !params.period) {
        statsParams.period = 'month';
      }
      const { data } = await api.get('/adaptations/stats', { params: statsParams });
      setStats(data);
    } catch {
      // backend may be outdated
    }
  };

  const loadProducts = async () => {
    try {
      const { data } = await api.get('/products');
      setProducts(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAdaptations();
    loadStats();
  }, [filters]);

  useEffect(() => {
    if (showModal) loadProducts();
  }, [showModal]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (adapt: Adaptation) => {
    setEditing(adapt);
    setForm({
      type: adapt.type,
      sfiDate: adapt.sfiDate || '',
      orderDate: adapt.orderDate || '',
      fittingDate: adapt.fittingDate || '',
      clientId: adapt.clientId,
      clientName: adapt.clientName,
      location: adapt.location,
      storeName: adapt.storeName || '',
      productId: adapt.productId,
      priceType: adapt.priceType || 'BILATERAL',
      paymentMethod: adapt.paymentMethod,
      financeira: adapt.financeira || '',
      installments: adapt.installments,
      installmentValue: Number(adapt.installmentValue) || 0,
      paymentDay: adapt.paymentDay,
      financed: adapt.financed,
      consolidation: adapt.consolidation,
      consolidationValue: Number(adapt.consolidationValue) || 0,
      deviceValue: Number(adapt.deviceValue) || 0,
      discount: Number(adapt.discount) || 0,
      completed: adapt.completed,
      completionDate: adapt.completionDate || '',
      notes: adapt.notes || '',
    });
    setShowModal(true);
  };

  const handleProductChange = (productId: number) => {
    const product = products.find((p) => p.id === productId);
    const priceType = form.priceType;
    const price = product
      ? priceType === 'MONOAURAL'
        ? Number(product.monoauralPrice)
        : Number(product.bilateralPrice)
      : 0;
    setForm({
      ...form,
      productId,
      deviceValue: price,
    });
  };

  const handlePriceTypeChange = (priceType: 'BILATERAL' | 'MONOAURAL') => {
    const product = products.find((p) => p.id === form.productId);
    const price = product
      ? priceType === 'MONOAURAL'
        ? Number(product.monoauralPrice)
        : Number(product.bilateralPrice)
      : 0;
    setForm({ ...form, priceType, deviceValue: price });
  };

  const totalValue = form.deviceValue - form.discount;
  const totalWithConsolidation = form.consolidation
    ? totalValue + form.consolidationValue
    : totalValue;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body: Record<string, any> = {
      type: form.type,
      clientId: form.clientId,
      clientName: form.clientName,
      location: form.location,
      productId: form.productId,
      priceType: form.priceType,
      paymentMethod: form.paymentMethod,
      deviceValue: form.deviceValue,
      discount: form.discount,
      consolidation: form.consolidation,
      consolidationValue: form.consolidation ? form.consolidationValue : null,
      completed: form.completed,
      notes: form.notes || null,
    };
    if (form.type === 'SFI' && form.sfiDate) body.sfiDate = form.sfiDate;
    if (form.type === 'ORDER') {
      if (form.orderDate) body.orderDate = form.orderDate;
      if (form.fittingDate) body.fittingDate = form.fittingDate;
    }
    if (form.location === 'Loja' && form.storeName) body.storeName = form.storeName;
    if (form.paymentMethod === 'DPA' || form.paymentMethod === 'DPA_AA') {
      body.financeira = form.financeira || null;
      body.installments = form.installments;
      body.installmentValue = form.installmentValue;
      body.paymentDay = form.paymentDay;
      body.financed = form.financed;
    }
    if (form.completed && form.completionDate) body.completionDate = form.completionDate;
    try {
      if (editing) {
        await api.patch(`/adaptations/${editing.id}`, body);
        toast.success('Adaptação atualizada');
      } else {
        await api.post('/adaptations', body);
        toast.success('Adaptação criada');
      }
      setShowModal(false);
      loadAdaptations();
      loadStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/adaptations/${id}`);
      toast.success('Adaptação removida');
      loadAdaptations();
      loadStats();
    } catch {
      toast.error('Erro ao remover');
    }
  };

  const typeLabel = (t: string) => (t === 'SFI' ? 'SFI' : 'Order');
  const locationLabel = (l: string) => l;

  const exportExcel = () => {
    const data = adaptations.map((a) => ({
      'Data': a.type === 'SFI' ? (a.sfiDate || '-') : (a.orderDate || '-'),
      'Tipo': a.type,
      'Cliente': a.clientName,
      'ID Cliente': a.clientId,
      'Produto': a.product?.name || `ID: ${a.productId}`,
      'Local': a.location + (a.storeName ? ` (${a.storeName})` : ''),
      'Financiamento': a.financeira || '-',
      'Estado Financiamento': a.financeira ? (a.financed ? 'Ativo' : 'Inativo') : '-',
      'Valor Aparelho': Number(a.deviceValue),
      'Desconto': Number(a.discount),
      'Total s/ Consolidação': Number(a.totalValue),
      'Total c/ Consolidação': Number(a.totalWithConsolidation),
      'Estado': a.returned ? 'Devolvida' : a.completed ? 'Concluída' : 'Pendente',
      'Método Pagamento': a.paymentMethod,
      'Data Criação': new Date(a.createdAt).toLocaleDateString('pt-PT'),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Adaptações');
    XLSX.writeFile(wb, `adaptacoes_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    const rows = adaptations.map((a) => [
      a.type === 'SFI' ? (a.sfiDate || '-') : (a.orderDate || '-'),
      a.type,
      a.clientName,
      a.product?.name || `ID: ${a.productId}`,
      a.location + (a.storeName ? ` (${a.storeName})` : ''),
      a.financeira || '-',
      a.financeira ? (a.financed ? 'Ativo' : 'Inativo') : '-',
      `€${Number(a.totalWithConsolidation).toFixed(2)}`,
      a.returned ? 'Devolvida' : a.completed ? 'Concluída' : 'Pendente',
    ]);
    doc.setFontSize(16);
    doc.text('Relatório de Adaptações', 14, 20);
    doc.setFontSize(10);
    doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-PT')}`, 14, 28);
    autoTable(doc, {
      startY: 34,
      head: [['Data', 'Tipo', 'Cliente', 'Produto', 'Local', 'Financeira', 'Estado Fin.', 'Total', 'Estado']],
      body: rows,
      styles: { fontSize: 7 },
      headStyles: { fillColor: [22, 163, 74] },
    });
    doc.save(`adaptacoes_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const cards = [
    {
      label: 'Nº Adaptações',
      value: stats?.count ?? 0,
      color: 'bg-blue-500',
    },
    {
      label: 'Total s/ Consolidação (€)',
      value: (stats?.totalSemConsolidacao ?? 0).toFixed(2),
      color: 'bg-green-500',
    },
    {
      label: 'Total c/ Consolidação (€)',
      value: (stats?.totalComConsolidacao ?? 0).toFixed(2),
      color: 'bg-purple-500',
    },
    {
      label: 'Total s/ IVA 6% (€)',
      value: (stats?.totalSemIva ?? 0).toFixed(2),
      color: 'bg-orange-500',
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Adaptações</h1>
        <div className="flex gap-2">
          <button
            onClick={exportExcel}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Exportar Excel
          </button>
          <button
            onClick={exportPdf}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
          >
            Exportar PDF
          </button>
          <button
            onClick={openCreate}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            + Nova Adaptação
          </button>
        </div>
      </div>

      {/* Summary Cards */}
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
          {/* Period */}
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
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Data início</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, startDate: e.target.value, period: '' as any }));
              }}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Data fim</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, endDate: e.target.value, period: '' as any }));
              }}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* Search */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Cliente/ID</label>
            <input
              type="text"
              placeholder="Pesquisar..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500 w-40"
            />
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Estado</label>
            <select
              value={filters.completed}
              onChange={(e) => handleFilterChange('completed', e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">Todos</option>
              <option value="false">Pendente</option>
              <option value="true">Concluída</option>
            </select>
          </div>

          {/* Financiada */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Financiada</label>
            <select
              value={filters.financed}
              onChange={(e) => handleFilterChange('financed', e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">Todas</option>
              <option value="true">Sim</option>
              <option value="false">Não</option>
            </select>
          </div>

          {/* Financeira */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Financiamento</label>
            <select
              value={filters.financeira}
              onChange={(e) => handleFilterChange('financeira', e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">Todas</option>
              <option value="Credibom">Credibom</option>
              <option value="BBVA">BBVA</option>
              <option value="Abanca">Abanca</option>
              <option value="AA">AA</option>
            </select>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Local</label>
            <select
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="">Todos</option>
              <option value="HV">HV</option>
              <option value="Loja">Loja</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Data</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Tipo</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Cliente</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Produto</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Local</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Financiamento</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Total</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Estado</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {adaptations.map((a) => (
                <tr
                  key={a.id}
                  className={`hover:bg-gray-50 ${a.returned ? 'bg-red-50' : !a.completed ? 'bg-orange-50' : ''}`}
                >
                  <td className="px-4 py-4 text-sm text-gray-600 whitespace-nowrap">
                    {a.type === 'SFI' ? (a.sfiDate || '-') : (a.orderDate || '-')}
                  </td>
                  <td className="px-4 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${a.type === 'SFI' ? 'bg-purple-100 text-purple-800' : 'bg-orange-100 text-orange-800'}`}>
                      {typeLabel(a.type)}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-medium">{a.clientName}</div>
                    <div className="text-xs text-gray-400">ID: {a.clientId}</div>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {a.product?.name || `ID: ${a.productId}`}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {locationLabel(a.location)}
                    {a.storeName && <span className="text-xs text-gray-400 ml-1">({a.storeName})</span>}
                  </td>
                  <td className="px-4 py-4 text-sm">
                    <div>{a.financeira || '-'}</div>
                    {a.financeira && (
                      <span className={`text-xs font-medium ${a.financed ? 'text-green-600' : 'text-red-500'}`}>
                        {a.financed ? 'Ativo' : 'Inativo'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 font-medium">€{Number(a.totalWithConsolidation).toFixed(2)}</td>
                  <td className="px-4 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${a.returned ? 'bg-red-100 text-red-800' : a.completed ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {a.returned ? 'Devolvida' : a.completed ? 'Concluída' : 'Pendente'}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right space-x-2">
                    <button
                      onClick={() => openEdit(a)}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(a.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
              {adaptations.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                    Nenhuma adaptação encontrada
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-4 md:p-8 w-full max-w-[95vw] md:max-w-3xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">
              {editing ? 'Editar Adaptação' : 'Nova Adaptação'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Tipo */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-blue-800">Tipo de Adaptação</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                    <select
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value as 'SFI' | 'ORDER' })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="SFI">SFI</option>
                      <option value="ORDER">Order</option>
                    </select>
                  </div>
                  {form.type === 'SFI' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Data SFI</label>
                      <input
                        type="date"
                        value={form.sfiDate}
                        onChange={(e) => setForm({ ...form, sfiDate: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  )}
                  {form.type === 'ORDER' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Data da Order</label>
                        <input
                          type="date"
                          value={form.orderDate}
                          onChange={(e) => setForm({ ...form, orderDate: e.target.value })}
                          className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Data do Fitting</label>
                        <input
                          type="date"
                          value={form.fittingDate}
                          onChange={(e) => setForm({ ...form, fittingDate: e.target.value })}
                          className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Dados do Cliente */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-gray-800">Dados do Cliente</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ID do Cliente</label>
                    <input
                      type="text"
                      value={form.clientId}
                      onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Cliente</label>
                    <input
                      type="text"
                      value={form.clientName}
                      onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Dados do Local */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-gray-800">Dados do Local</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Local</label>
                    <select
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value as 'HV' | 'Loja' })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="HV">HV</option>
                      <option value="Loja">Loja</option>
                    </select>
                  </div>
                  {form.location === 'Loja' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Loja</label>
                      <input
                        type="text"
                        value={form.storeName}
                        onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                        required
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Dados do Aparelho */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-gray-800">Dados do Aparelho</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Aparelho</label>
                    <select
                      value={form.productId}
                      onChange={(e) => handleProductChange(parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      required
                    >
                      <option value="">Selecionar aparelho...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — Bilateral: €{Number(p.bilateralPrice).toFixed(2)} | Mono: €{Number(p.monoauralPrice).toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Preço</label>
                    <div className="flex gap-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="priceType"
                          value="BILATERAL"
                          checked={form.priceType === 'BILATERAL'}
                          onChange={() => handlePriceTypeChange('BILATERAL')}
                          className="text-green-600"
                        />
                        <span className="text-sm">Bilateral</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="priceType"
                          value="MONOAURAL"
                          checked={form.priceType === 'MONOAURAL'}
                          onChange={() => handlePriceTypeChange('MONOAURAL')}
                          className="text-green-600"
                        />
                        <span className="text-sm">Monoaural</span>
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Valor do Aparelho (€)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={rawValues.deviceValue !== undefined ? rawValues.deviceValue : form.deviceValue.toFixed(2)}
                      onFocus={() => initRaw('deviceValue', form.deviceValue)}
                      onChange={(e) => updateRaw('deviceValue', e.target.value)}
                      onBlur={() => commitRaw('deviceValue')}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Método de Pagamento */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-gray-800">Método de Pagamento</h3>
                <div>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as 'PP' | 'DPA' | 'DPA_AA' })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="PP">PP</option>
                    <option value="DPA">DPA</option>
                    <option value="DPA_AA">DPA AA</option>
                  </select>
                </div>
              </div>

              {/* Dados do Financiamento */}
              {(form.paymentMethod === 'DPA' || form.paymentMethod === 'DPA_AA') && (
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <h3 className="font-semibold mb-3 text-yellow-800">Dados do Financiamento</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Financeira</label>
                      <select
                        value={form.financeira}
                        onChange={(e) => setForm({ ...form, financeira: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">Selecionar...</option>
                        <option value="Credibom">Credibom</option>
                        <option value="BBVA">BBVA</option>
                        <option value="Abanca">Abanca</option>
                        <option value="AA">AA</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nº Prestações</label>
                      <input
                        type="number"
                        min="0"
                        value={form.installments}
                        onChange={(e) => setForm({ ...form, installments: parseInt(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Valor Prestação (€)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={rawValues.installmentValue !== undefined ? rawValues.installmentValue : form.installmentValue.toFixed(2)}
                        onFocus={() => initRaw('installmentValue', form.installmentValue)}
                        onChange={(e) => updateRaw('installmentValue', e.target.value)}
                        onBlur={() => commitRaw('installmentValue')}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Dia de Pagamento</label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        value={form.paymentDay}
                        onChange={(e) => setForm({ ...form, paymentDay: parseInt(e.target.value) || 1 })}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Financiada</label>
                      <select
                        value={form.financed ? 'sim' : 'nao'}
                        onChange={(e) => setForm({ ...form, financed: e.target.value === 'sim' })}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="nao">Não</option>
                        <option value="sim">Sim</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Dados da Consolidação */}
              <div className="bg-purple-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-purple-800">Dados da Consolidação</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Consolidação</label>
                    <select
                      value={form.consolidation ? 'sim' : 'nao'}
                      onChange={(e) => setForm({ ...form, consolidation: e.target.value === 'sim' })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="nao">Não</option>
                      <option value="sim">Sim</option>
                    </select>
                  </div>
                  {form.consolidation && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Valor da Consolidação (€)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={rawValues.consolidationValue !== undefined ? rawValues.consolidationValue : form.consolidationValue.toFixed(2)}
                        onFocus={() => initRaw('consolidationValue', form.consolidationValue)}
                        onChange={(e) => updateRaw('consolidationValue', e.target.value)}
                        onBlur={() => commitRaw('consolidationValue')}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Valor da Adaptação */}
              <div className="bg-green-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-green-800">Valor da Adaptação</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Valor dos Aparelhos (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.deviceValue}
                      readOnly
                      className="w-full px-4 py-2 border bg-gray-100 rounded-lg text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Desconto (€)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={rawValues.discount !== undefined ? rawValues.discount : form.discount.toFixed(2)}
                      onFocus={() => initRaw('discount', form.discount)}
                      onChange={(e) => updateRaw('discount', e.target.value)}
                      onBlur={() => commitRaw('discount')}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Valor Total da Adaptação (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={totalValue.toFixed(2)}
                      readOnly
                      className="w-full px-4 py-2 border bg-gray-100 rounded-lg font-bold text-gray-700"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Valor Total + Consolidação (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={totalWithConsolidation.toFixed(2)}
                      readOnly
                      className="w-full px-4 py-2 border bg-gray-100 rounded-lg font-bold text-green-700"
                    />
                  </div>
                </div>
              </div>

              {/* Conclusão */}
              <div className="bg-teal-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3 text-teal-800">Conclusão</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Adaptação Concluída</label>
                    <select
                      value={form.completed ? 'sim' : 'nao'}
                      onChange={(e) => setForm({ ...form, completed: e.target.value === 'sim' })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="nao">Não</option>
                      <option value="sim">Sim</option>
                    </select>
                  </div>
                  {form.completed && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Data da Conclusão</label>
                      <input
                        type="date"
                        value={form.completionDate}
                        onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  )}
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
                    <textarea
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      rows={3}
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
