import { useEffect, useState, useRef } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Ficha {
  id: number;
  name: string;
  description: string | null;
  link: string | null;
  fileUrl: string | null;
  createdAt: string;
}

function fileUrl(url: string | null) {
  if (!url) return '';
  return url.startsWith('/uploads') ? `/aa${url}` : url;
}

function getFileType(url: string): 'image' | 'video' | 'pdf' | 'other' {
  const ext = url.split('?')[0].toLowerCase();
  if (/\.(png|jpg|jpeg)$/.test(ext)) return 'image';
  if (/\.(mp4|webm|mov|avi)$/.test(ext)) return 'video';
  if (/\.pdf$/.test(ext)) return 'pdf';
  return 'other';
}

function getYoutubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]+)/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

export default function FichasTecnicas() {
  const [records, setRecords] = useState<Ficha[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Ficha | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ name: '', description: '', link: '' });
  const [file, setFile] = useState<File | null>(null);
  const [sortBy, setSortBy] = useState<'createdAt' | 'name'>('createdAt');
  const [viewFile, setViewFile] = useState<string | null>(null);

  const loadRecords = async () => {
    const params: any = {};
    if (search) params.search = search;
    const { data } = await api.get('/fichas-tecnicas', { params });
    setRecords(data);
  };

  useEffect(() => { loadRecords(); }, [search]);

  const sorted = [...records].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', link: '' });
    setFile(null);
    setShowModal(true);
  };

  const openEdit = (r: Ficha) => {
    setEditing(r);
    setForm({ name: r.name, description: r.description || '', link: r.link || '' });
    setFile(null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Nome é obrigatório'); return; }
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      if (form.description) fd.append('description', form.description);
      if (form.link) fd.append('link', form.link);
      if (file) fd.append('file', file);

      if (editing) {
        await api.patch(`/fichas-tecnicas/${editing.id}`, { name: form.name, description: form.description, link: form.link });
        toast.success('Ficha técnica atualizada');
      } else {
        await api.post('/fichas-tecnicas', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Ficha técnica criada');
      }
      setShowModal(false);
      loadRecords();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem a certeza?')) return;
    try {
      await api.delete(`/fichas-tecnicas/${id}`);
      toast.success('Ficha técnica removida');
      loadRecords();
    } catch { toast.error('Erro ao remover'); }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold">Fichas Técnicas</h1>
        <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          + Novo Registo
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input
          type="text" placeholder="Pesquisar..." value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-64 px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Ordenar:</span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500">
            <option value="createdAt">Data de Criação</option>
            <option value="name">Nome</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((r) => (
          <div key={r.id} className="bg-white rounded-xl shadow flex flex-col overflow-hidden">
            {r.fileUrl && getFileType(r.fileUrl) === 'image' && (
              <img src={fileUrl(r.fileUrl)} alt={r.name} className="w-full h-28 object-cover cursor-pointer"
                onClick={() => window.open(fileUrl(r.fileUrl), '_blank')} />
            )}
            {r.fileUrl && getFileType(r.fileUrl) === 'video' && (
              <div className="relative w-full h-28 bg-black cursor-pointer group"
                onClick={() => window.open(fileUrl(r.fileUrl), '_blank')}>
                <video src={fileUrl(r.fileUrl)} className="w-full h-full object-cover" muted
                  onMouseEnter={(e) => e.currentTarget.play()}
                  onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="w-10 h-10 text-white opacity-70 group-hover:opacity-100 transition-opacity" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                </div>
              </div>
            )}
            {r.fileUrl && getFileType(r.fileUrl) === 'pdf' && (
              <div className="w-full h-28 bg-red-50 flex items-center justify-center cursor-pointer"
                onClick={() => window.open(fileUrl(r.fileUrl), '_blank')}>
                <span className="text-5xl">📄</span>
              </div>
            )}
            {!r.fileUrl && r.link && getYoutubeId(r.link) && (
              <div className="relative w-full h-28 bg-black cursor-pointer group"
                onClick={() => window.open(r.link!, '_blank')}>
                <img src={`https://img.youtube.com/vi/${getYoutubeId(r.link)}/hqdefault.jpg`} alt=""
                  className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="w-12 h-12 text-white opacity-80 group-hover:opacity-100 transition-opacity" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                  </svg>
                </div>
              </div>
            )}
            <div className="p-5 flex flex-col flex-1">
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-1">{r.name}</h3>
                {r.description && <p className="text-sm text-gray-600 mb-3 line-clamp-3">{r.description}</p>}
                <div className="space-y-1 text-sm">
                  {r.link && (
                    <a href={r.link} target="_blank" rel="noopener noreferrer"
                      className="text-blue-600 hover:underline block truncate">
                      🔗 {r.link}
                    </a>
                  )}
                </div>
              </div>
              {(r.fileUrl || (r.link && getYoutubeId(r.link))) && (
                <div className="flex gap-2 mt-2">
                  <button onClick={() => window.open(r.fileUrl ? fileUrl(r.fileUrl) : r.link!, '_blank')}
                    className="flex-1 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200">
                    Ver
                  </button>
                  {r.fileUrl && (
                    <a href={fileUrl(r.fileUrl)} download
                      className="flex-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm text-center hover:bg-blue-700">
                      Download
                    </a>
                  )}
                </div>
              )}
              <div className="flex justify-between items-center mt-3 pt-3 border-t text-xs text-gray-400">
                <span>{new Date(r.createdAt).toLocaleDateString('pt-PT')}</span>
                <div className="space-x-2">
                  <button onClick={() => openEdit(r)} className="text-blue-600 hover:text-blue-800">Editar</button>
                  <button onClick={() => handleDelete(r.id)} className="text-red-600 hover:text-red-800">Remover</button>
                </div>
              </div>
            </div>
          </div>
        ))}
        {sorted.length === 0 && (
          <p className="col-span-full text-center text-gray-500 py-12">Nenhum registo encontrado</p>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-4 md:p-8 w-full max-w-[95vw] md:max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">{editing ? 'Editar' : 'Novo'} Registo</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input type="text" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <textarea value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" rows={3} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Link</label>
                <input type="url" value={form.link} placeholder="https://..."
                  onChange={(e) => setForm({ ...form, link: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {!editing && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ficheiro (PDF, PNG, JPEG, MP4, WebM, MOV, AVI)</label>
                  <input type="file" ref={fileInputRef}
                    accept=".pdf,.png,.jpg,.jpeg,.mp4,.webm,.mov,.avi"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                  {file && (
                    <p className="text-xs text-gray-500 mt-1">{file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</p>
                  )}
                </div>
              )}
              <div className="flex gap-3 justify-end pt-4 border-t">
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancelar</button>
                <button type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
