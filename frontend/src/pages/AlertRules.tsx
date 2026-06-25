import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../services/auth';
import toast from 'react-hot-toast';

interface AlertRule {
  id: number;
  name: string;
  description: string;
  entityType: string;
  condition: string;
  daysThreshold: number;
  enabled: boolean;
}

export default function AlertRules() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AlertRule | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    entityType: 'adaptation',
    condition: 'not_completed',
    daysThreshold: 1,
    enabled: true,
  });

  const loadRules = async () => {
    try {
      const { data } = await api.get('/notifications/rules');
      setRules(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadRules();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      description: '',
      entityType: 'adaptation',
      condition: 'not_completed',
      daysThreshold: 1,
      enabled: true,
    });
    setShowModal(true);
  };

  const openEdit = (rule: AlertRule) => {
    setEditing(rule);
    setForm({
      name: rule.name,
      description: rule.description,
      entityType: rule.entityType,
      condition: rule.condition,
      daysThreshold: rule.daysThreshold,
      enabled: rule.enabled,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.patch(`/notifications/rules/${editing.id}`, form);
        toast.success('Regra atualizada');
      } else {
        await api.post('/notifications/rules', form);
        toast.success('Regra criada');
      }
      setShowModal(false);
      loadRules();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/notifications/rules/${id}`);
      toast.success('Regra removida');
      loadRules();
    } catch {
      toast.error('Erro ao remover');
    }
  };

  const toggleEnabled = async (rule: AlertRule) => {
    try {
      await api.patch(`/notifications/rules/${rule.id}`, { enabled: !rule.enabled });
      loadRules();
    } catch {
      toast.error('Erro ao alterar estado');
    }
  };

  const conditionLabels: Record<string, string> = {
    not_completed: 'Não concluída após X dias',
    financiado: 'Financiada sem conclusão após X dias',
    order_no_fitting: 'Order sem data de fitting após X dias',
  };

  const entityLabels: Record<string, string> = {
    adaptation: 'Adaptação',
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Alertas</h1>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            + Nova Regra
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Nome</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Condição</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Entidade</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Dias</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Ativo</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className="font-medium">{rule.name}</div>
                    {rule.description && (
                      <div className="text-xs text-gray-400">{rule.description}</div>
                    )}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {conditionLabels[rule.condition] || rule.condition}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {entityLabels[rule.entityType] || rule.entityType}
                  </td>
                  <td className="px-4 py-4 text-sm font-mono">{rule.daysThreshold}</td>
                  <td className="px-4 py-4">
                    {isAdmin ? (
                      <button
                        onClick={() => toggleEnabled(rule)}
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          rule.enabled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {rule.enabled ? 'Sim' : 'Não'}
                      </button>
                    ) : (
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          rule.enabled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {rule.enabled ? 'Sim' : 'Não'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right space-x-2">
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => openEdit(rule)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(rule.id)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Remover
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {rules.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    Nenhuma regra encontrada
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && isAdmin && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 w-full max-w-[95vw] md:max-w-lg">
            <h2 className="text-xl font-bold mb-6">
              {editing ? 'Editar Regra' : 'Nova Regra de Alerta'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Entidade</label>
                  <select
                    value={form.entityType}
                    onChange={(e) => setForm({ ...form, entityType: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="adaptation">Adaptação</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Condição</label>
                  <select
                    value={form.condition}
                    onChange={(e) => setForm({ ...form, condition: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="not_completed">Não concluída após X dias</option>
                    <option value="financiado">Financiada sem conclusão após X dias</option>
                    <option value="order_no_fitting">Order sem fitting após X dias</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dias (threshold)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.daysThreshold}
                    onChange={(e) => setForm({ ...form, daysThreshold: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ativo</label>
                  <select
                    value={form.enabled ? 'sim' : 'nao'}
                    onChange={(e) => setForm({ ...form, enabled: e.target.value === 'sim' })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="sim">Sim</option>
                    <option value="nao">Não</option>
                  </select>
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
