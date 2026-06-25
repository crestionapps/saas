import { useEffect, useState } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from '@hello-pangea/dnd';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Client {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
}

interface Deal {
  id: number;
  title: string;
  value: number;
  stage: string;
  client: Client;
  product: Product;
}

const stages = [
  { key: 'lead', label: 'Lead', color: 'bg-gray-100' },
  { key: 'qualified', label: 'Qualificado', color: 'bg-blue-100' },
  { key: 'proposal', label: 'Proposta', color: 'bg-yellow-100' },
  { key: 'negotiation', label: 'Negociação', color: 'bg-purple-100' },
  { key: 'won', label: 'Ganho', color: 'bg-green-100' },
  { key: 'lost', label: 'Perdido', color: 'bg-red-100' },
];

export default function Kanban() {
  const [columns, setColumns] = useState<Record<string, Deal[]>>({});

  useEffect(() => {
    api.get('/deals/kanban').then(({ data }) => setColumns(data));
  }, []);

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;

    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    )
      return;

    const newColumns = { ...columns };
    const sourceCol = [...newColumns[source.droppableId]];
    const [removed] = sourceCol.splice(source.index, 1);

    if (source.droppableId === destination.droppableId) {
      sourceCol.splice(destination.index, 0, removed);
      newColumns[source.droppableId] = sourceCol;
    } else {
      const destCol = [...newColumns[destination.droppableId]];
      destCol.splice(destination.index, 0, {
        ...removed,
        stage: destination.droppableId,
      });
      newColumns[source.droppableId] = sourceCol;
      newColumns[destination.droppableId] = destCol;
    }

    setColumns(newColumns);

    try {
      await api.patch(`/deals/${draggableId}/stage`, {
        stage: destination.droppableId,
      });
    } catch {
      toast.error('Erro ao atualizar estágio');
      const { data } = await api.get('/deals/kanban');
      setColumns(data);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Pipeline de Vendas (Kanban)</h1>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((stage) => (
            <div
              key={stage.key}
              className="flex-shrink-0 w-72 bg-gray-50 rounded-xl"
            >
              <div
                className={`px-4 py-3 rounded-t-xl font-semibold text-sm ${stage.color}`}
              >
                {stage.label}
                <span className="ml-2 text-gray-500">
                  ({columns[stage.key]?.length || 0})
                </span>
              </div>
              <Droppable droppableId={stage.key}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`p-2 min-h-[200px] transition-colors ${
                      snapshot.isDraggingOver ? 'bg-blue-50' : ''
                    }`}
                  >
                    {(columns[stage.key] || []).map(
                      (deal: Deal, index: number) => (
                        <Draggable
                          key={deal.id}
                          draggableId={String(deal.id)}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`bg-white p-3 mb-2 rounded-lg shadow-sm border ${
                                snapshot.isDragging
                                  ? 'shadow-lg border-blue-300'
                                  : 'border-gray-200'
                              }`}
                            >
                              <div className="font-medium text-sm">
                                {deal.title}
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                {deal.client?.name}
                              </div>
                              <div className="text-xs text-gray-500">
                                {deal.product?.name}
                              </div>
                              <div className="text-sm font-semibold mt-2 text-green-700">
                                €{Number(deal.value).toFixed(2)}
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ),
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}
