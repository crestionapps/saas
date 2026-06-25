import { useEffect, useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Client {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
  bilateralPrice: number;
  monoauralPrice: number;
}

interface Deal {
  id: number;
  title: string;
  value: number;
  stage: string;
  notes: string;
  client: Client;
  product: Product;
  createdAt: string;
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
  lead: 'bg-gray-100 text-gray-800',
  qualified: 'bg-blue-100 text-blue-800',
  proposal: 'bg-yellow-100 text-yellow-800',
  negotiation: 'bg-purple-100 text-purple-800',
  won: 'bg-green-100 text-green-800',
  lost: 'bg-red-100 text-red-800',
};

export default function Deals() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [stageFilter, setStageFilter] = useState('');
  const [form, setForm] = useState({
    title: '',
    value: 0,
    stage: 'lead',
    notes: '',
    clientId: 0,
    productId: 0,
  });

  const loadDeals = async () => {
    const params = stageFilter ? { stage: stageFilter } : {};
    const { data } = await api.get('/deals', { params });
    setDeals(data);
  };

  useEffect(() => {
    loadDeals();
    api.get('/clients').then(({ data }) => setClients(data));
    api.get('/products').then(({ data }) => setProducts(data));
  }, [stageFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      value: 0,
      stage: 'lead',
      notes: '',
      clientId: 0,
      productId: 0,
    });
    setShowModal(true);
  };

  const openEdit = (deal: Deal) => {
    setEditing(deal);
    setForm({
      title: deal.title,
      value: Number(deal.value),
      stage: deal.stage,
      notes: deal.notes || '',
      clientId: deal.client.id,
      productId: deal.product.id,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.patch(`/deals/${editing.id}`, form);
        toast.success('Negócio atualizado');
      } else {
        await api.post('/deals', form);
        toast.success('Negócio criado');
      }
      setShowModal(false);
      loadDeals();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/deals/${id}`);
      toast.success('Negócio removido');
      loadDeals();
    } catch {
      toast.error('Erro ao remover');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Negócios</h1>
        <button
          onClick={openCreate}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
        >
          + Novo Negócio
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {['', 'lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'].map(
          (stage) => (
            <button
              key={stage}
              onClick={() => setStageFilter(stage)}
              className={`px-3 py-1 rounded-full text-sm ${
                stageFilter === stage
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {stage ? stageLabels[stage] : 'Todos'}
            </button>
          ),
        )}
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Título</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Cliente</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Produto</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Valor</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Estágio</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {deals.map((deal) => (
                <tr key={deal.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">{deal.title}</td>
                  <td className="px-6 py-4 text-gray-600">{deal.client.name}</td>
                  <td className="px-6 py-4 text-gray-600">{deal.product.name}</td>
                  <td className="px-6 py-4">€{Number(deal.value).toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-sm ${stageColors[deal.stage]}`}>
                      {stageLabels[deal.stage]}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => openEdit(deal)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(deal.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
              {deals.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Nenhum negócio encontrado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white rounded-xl p-8 w-full max-w-[95vw] md:max-w-2xl">
            <h2 className="text-xl font-bold mb-6">
              {editing ? 'Editar Negócio' : 'Novo Negócio'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cliente</label>
                  <select
                    value={form.clientId}
                    onChange={(e) => setForm({ ...form, clientId: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value={0}>Selecione</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Produto</label>
                  <select
                    value={form.productId}
                    onChange={(e) => setForm({ ...form, productId: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value={0}>Selecione</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valor (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Estágio</label>
                  <select
                    value={form.stage}
                    onChange={(e) => setForm({ ...form, stage: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {Object.entries(stageLabels).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
                  rows={3}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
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
