import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../services/auth';
import toast from 'react-hot-toast';

interface Product {
  id: number;
  name: string;
  description: string;
  bilateralPrice: number;
  monoauralPrice: number;
  deviceType: string;
  powerSource: string;
  batterySize: string | null;
  createdAt: string;
}

const deviceTypeLabels: Record<string, string> = {
  ric: 'RIC',
  intra: 'Intra',
  bte: 'BTE',
};

const powerSourceLabels: Record<string, string> = {
  recarregavel: 'Recarregável',
  pilhas: 'Pilhas',
};

const batterySizeLabels: Record<string, string> = {
  '10': 'Pilha 10',
  '13': 'Pilha 13',
  '312': 'Pilha 312',
  '675': 'Pilha 675',
};

export default function Products() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [rawValues, setRawValues] = useState<Record<string, string>>({});
  const initRaw = (field: string, value: number) => {
    setRawValues((prev) => ({ ...prev, [field]: value.toFixed(2) }));
  };
  const updateRaw = (field: string, raw: string) => {
    setRawValues((prev) => ({ ...prev, [field]: raw }));
  };
  const commitRaw = (field: string, setter: (v: number) => void) => {
    const raw = rawValues[field];
    if (raw !== undefined) {
      const num = parseFloat(raw.replace(',', '.'));
      const clean = isNaN(num) ? 0 : parseFloat(num.toFixed(2));
      setter(clean);
      setRawValues((prev) => { const next = { ...prev }; delete next[field]; return next; });
    }
  };
  const [form, setForm] = useState({
    name: '',
    description: '',
    bilateralPrice: 0,
    monoauralPrice: 0,
    deviceType: 'ric',
    powerSource: 'recarregavel',
    batterySize: '',
  });

  const loadProducts = async () => {
    const params = search ? { search } : {};
    const { data } = await api.get('/products', { params });
    setProducts(data);
  };

  useEffect(() => {
    loadProducts();
  }, [search]);

  const openCreate = () => {
    setEditing(null);
    setRawValues({});
    setForm({
      name: '',
      description: '',
      bilateralPrice: 0,
      monoauralPrice: 0,
      deviceType: 'ric',
      powerSource: 'recarregavel',
      batterySize: '',
    });
    setShowModal(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setRawValues({});
    setForm({
      name: product.name,
      description: product.description || '',
      bilateralPrice: Number(product.bilateralPrice),
      monoauralPrice: Number(product.monoauralPrice),
      deviceType: product.deviceType,
      powerSource: product.powerSource,
      batterySize: product.batterySize || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      ...form,
      batterySize: form.powerSource === 'pilhas' ? form.batterySize : null,
    };
    try {
      if (editing) {
        await api.patch(`/products/${editing.id}`, body);
        toast.success('Produto atualizado');
      } else {
        await api.post('/products', body);
        toast.success('Produto criado');
      }
      setShowModal(false);
      loadProducts();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Produto removido');
      loadProducts();
    } catch {
      toast.error('Erro ao remover');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Aparelhos Auditivos</h1>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            + Novo Aparelho
          </button>
        )}
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Buscar aparelhos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full md:w-96 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
        />
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Nome</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Tipo</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Alimentação</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Pilha</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Preço Bilateral</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Preço Monoaural</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className="font-medium">{product.name}</div>
                    {product.description && (
                      <div className="text-xs text-gray-400">{product.description}</div>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                      {deviceTypeLabels[product.deviceType] || product.deviceType}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {powerSourceLabels[product.powerSource] || product.powerSource}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-600">
                    {product.batterySize
                      ? batterySizeLabels[product.batterySize] || product.batterySize
                      : '-'}
                  </td>
                  <td className="px-4 py-4 font-medium">€{Number(product.bilateralPrice).toFixed(2)}</td>
                  <td className="px-4 py-4 font-medium">€{Number(product.monoauralPrice).toFixed(2)}</td>
                  <td className="px-4 py-4 text-right space-x-2">
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => openEdit(product)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Remover
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    Nenhum aparelho encontrado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && isAdmin && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 w-full max-w-[95vw] md:max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">
              {editing ? 'Editar Aparelho Auditivo' : 'Novo Aparelho Auditivo'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                    rows={2}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Aparelho</label>
                  <select
                    value={form.deviceType}
                    onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="ric">RIC</option>
                    <option value="intra">Intra</option>
                    <option value="bte">BTE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Alimentação</label>
                  <select
                    value={form.powerSource}
                    onChange={(e) => setForm({ ...form, powerSource: e.target.value, batterySize: '' })}
                    className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="recarregavel">Recarregável</option>
                    <option value="pilhas">Pilhas</option>
                  </select>
                </div>

                {form.powerSource === 'pilhas' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tamanho da Pilha</label>
                    <select
                      value={form.batterySize}
                      onChange={(e) => setForm({ ...form, batterySize: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      required
                    >
                      <option value="">Selecionar...</option>
                      <option value="10">Pilha 10</option>
                      <option value="13">Pilha 13</option>
                      <option value="312">Pilha 312</option>
                      <option value="675">Pilha 675</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preço Bilateral</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">€</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={rawValues.bilateralPrice !== undefined ? rawValues.bilateralPrice : form.bilateralPrice.toFixed(2)}
                      onFocus={() => initRaw('bilateralPrice', form.bilateralPrice)}
                      onChange={(e) => updateRaw('bilateralPrice', e.target.value)}
                      onBlur={() => commitRaw('bilateralPrice', (v) => setForm((f) => ({ ...f, bilateralPrice: v })))}
                      className="w-full pl-8 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preço Monoaural</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">€</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={rawValues.monoauralPrice !== undefined ? rawValues.monoauralPrice : form.monoauralPrice.toFixed(2)}
                      onFocus={() => initRaw('monoauralPrice', form.monoauralPrice)}
                      onChange={(e) => updateRaw('monoauralPrice', e.target.value)}
                      onBlur={() => commitRaw('monoauralPrice', (v) => setForm((f) => ({ ...f, monoauralPrice: v })))}
                      className="w-full pl-8 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-green-500"
                      required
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
