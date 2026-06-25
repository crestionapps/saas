import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';

interface LeadContact {
  id: number;
  date: string;
  observations: string;
  createdAt: string;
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

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState<Lead | null>(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactForm, setContactForm] = useState({ date: '', observations: '' });

  const loadLead = async () => {
    try {
      const { data } = await api.get(`/leads/${id}`);
      setLead(data);
    } catch {
      toast.error('Cliente não encontrado');
      navigate('/leads');
    }
  };

  useEffect(() => {
    loadLead();
  }, [id]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/leads/${id}/contacts`, contactForm);
      toast.success('Contacto adicionado');
      setShowContactForm(false);
      setContactForm({ date: '', observations: '' });
      loadLead();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao adicionar contacto');
    }
  };

  if (!lead) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const sortedContacts = [...(lead.contacts || [])].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return (
    <div>
      <button
        onClick={() => navigate('/leads')}
        className="text-gray-500 hover:text-gray-700 mb-4 inline-block"
      >
        &larr; Voltar
      </button>

      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold">{lead.name}</h1>
            <p className="text-gray-500 text-sm mt-1">ID: {lead.clientId}</p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              lead.location === 'HV'
                ? 'bg-green-100 text-green-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}
          >
            {lead.location}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mt-6">
          <div>
            <span className="text-sm text-gray-500">Local</span>
            <p className="font-medium">{lead.location}</p>
            {lead.storeName && (
              <p className="text-sm text-gray-600">Loja: {lead.storeName}</p>
            )}
          </div>
          <div>
            <span className="text-sm text-gray-500">Contactado por mim</span>
            <p className={`font-medium ${lead.everContacted ? 'text-green-600' : 'text-red-500'}`}>
              {lead.everContacted ? 'Sim' : 'Não'}
            </p>
          </div>
          <div>
            <span className="text-sm text-gray-500">Criado em</span>
            <p className="font-medium">{new Date(lead.createdAt).toLocaleDateString('pt-PT')}</p>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Registo de Contactos</h2>
        <button
          onClick={() => {
            setContactForm({
              date: new Date().toISOString().split('T')[0],
              observations: '',
            });
            setShowContactForm(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
        >
          + Novo Contacto
        </button>
      </div>

      <div className="space-y-3">
        {sortedContacts.map((contact) => (
          <div key={contact.id} className="bg-white rounded-lg shadow-sm border p-4">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm font-medium text-gray-500">
                {new Date(contact.date + 'T00:00:00').toLocaleDateString('pt-PT')}
              </span>
            </div>
            <p className="text-gray-800 whitespace-pre-wrap">{contact.observations}</p>
          </div>
        ))}
        {sortedContacts.length === 0 && (
          <p className="text-gray-500 text-center py-8">Nenhum contacto registado</p>
        )}
      </div>

      {showContactForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-4 md:p-8 w-full max-w-[95vw] md:max-w-lg">
            <h3 className="text-lg font-bold mb-6">Novo Contacto</h3>
            <form onSubmit={handleAddContact} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
                <input
                  type="date"
                  value={contactForm.date}
                  onChange={(e) => setContactForm({ ...contactForm, date: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
                <textarea
                  value={contactForm.observations}
                  onChange={(e) => setContactForm({ ...contactForm, observations: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  rows={5}
                  required
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowContactForm(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
