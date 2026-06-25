import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';

interface LeadContact {
  id: number;
  date: string;
  observations: string;
}

interface Lead {
  id: number;
  clientId: string;
  name: string;
  location: string;
  storeName: string | null;
  everContacted: boolean;
  contacts: LeadContact[];
  createdAt: string;
}

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    clientId: '',
    name: '',
    location: 'HV',
    storeName: '',
    everContacted: false,
  });

  const loadLeads = async () => {
    const params: any = {};
    if (search) params.search = search;
    const { data } = await api.get('/leads', { params });
    setLeads(data);
  };

  useEffect(() => {
    loadLeads();
  }, [search]);

  const openCreate = () => {
    setEditing(null);
    setForm({ clientId: '', name: '', location: 'HV', storeName: '', everContacted: false });
    setShowModal(true);
  };

  const openEdit = (lead: Lead) => {
    setEditing(lead);
    setForm({
      clientId: lead.clientId,
      name: lead.name,
      location: lead.location,
      storeName: lead.storeName || '',
      everContacted: lead.everContacted,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      ...form,
      storeName: form.location === 'Loja' ? form.storeName : null,
    };
    try {
      if (editing) {
        await api.patch(`/leads/${editing.id}`, body);
        toast.success('Cliente provável atualizado');
      } else {
        await api.post('/leads', body);
        toast.success('Cliente provável criado');
      }
      setShowModal(false);
      loadLeads();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/leads/${id}`);
      toast.success('Cliente provável removido');
      loadLeads();
    } catch {
      toast.error('Erro ao remover');
    }
  };

  const latestContact = (lead: Lead) => {
    if (!lead.contacts?.length) return '-';
    const sorted = [...lead.contacts].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    return sorted[0].date;
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Clientes Prováveis</h1>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/leads/report')}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
          >
            Relatório
          </button>
          <button
            onClick={openCreate}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            + Novo Cliente
          </button>
        </div>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Buscar por nome ou ID do cliente..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full md:w-96 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">ID</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">ID Cliente</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Nome</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Local</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Loja</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Contactado</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Último Contacto</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {leads.map((lead) => (
                <tr
                  key={lead.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => navigate(`/leads/${lead.id}`)}
                >
                  <td className="px-4 py-4 text-sm text-gray-500">{lead.id}</td>
                  <td className="px-4 py-4 text-sm font-mono">{lead.clientId}</td>
                  <td className="px-4 py-4 font-medium">{lead.name}</td>
                  <td className="px-4 py-4">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        lead.location === 'HV'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {lead.location}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {lead.storeName || '-'}
                  </td>
                  <td className="px-4 py-4">
                    {lead.everContacted ? (
                      <span className="text-green-600 font-medium">Sim</span>
                    ) : (
                      <span className="text-red-500">Não</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-500">{latestContact(lead)}</td>
                  <td className="px-4 py-4 text-right space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(lead);
                      }}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Editar
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(lead.id);
                      }}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                    Nenhum cliente provável encontrado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-4 md:p-8 w-full max-w-[95vw] md:max-w-2xl">
            <h2 className="text-xl font-bold mb-6">
              {editing ? 'Editar Cliente Provável' : 'Novo Cliente Provável'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ID do Cliente</label>
                  <input
                    type="text"
                    value={form.clientId}
                    onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Local</label>
                  <select
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value, storeName: '' })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="HV">HV (Visita Domiciliária)</option>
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
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-gray-700">
                  Alguma vez contactado por mim?
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.everContacted}
                    onChange={(e) => setForm({ ...form, everContacted: e.target.checked })}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm">{form.everContacted ? 'Sim' : 'Não'}</span>
                </label>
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
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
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
