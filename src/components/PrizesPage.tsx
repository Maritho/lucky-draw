import React, { useState } from 'react';
import { useAppContext } from '../context/AppProvider';
import { Plus, Trash2, Edit2, RotateCcw } from 'lucide-react';
import { cn } from '../utils';

export function PrizesPage() {
  const { prizes, addPrize, deletePrize, updatePrize, resetDraw } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({ name: '', targetCategory: 'Any' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updatePrize(editingId, formData);
    } else {
      addPrize(formData);
    }
    setIsModalOpen(false);
    setFormData({ name: '', targetCategory: 'Any' });
    setEditingId(null);
  };

  const openEdit = (p: any) => {
    setFormData({ name: p.name, targetCategory: p.targetCategory });
    setEditingId(p.id);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Prizes</h1>
          <p className="text-neutral-500 mt-1">Manage prizes and draw targets.</p>
        </div>
        <button
          onClick={() => {
            setFormData({ name: '', targetCategory: 'Any' });
            setEditingId(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm shadow-indigo-200"
        >
          <Plus className="w-4 h-4" />
          Add Prize
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {prizes.map(p => (
          <div key={p.id} className="bg-white border border-neutral-200 rounded-2xl shadow-sm p-5 flex flex-col">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">{p.name}</h3>
                <span className="inline-flex items-center px-2 py-1 mt-1 rounded-md text-xs font-medium bg-neutral-100 text-neutral-600">
                  Target: {p.targetCategory}
                </span>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(p)} className="p-1.5 text-neutral-400 hover:text-indigo-600 transition-colors rounded-lg hover:bg-neutral-50">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => deletePrize(p.id)} className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-auto pt-4 border-t border-neutral-100">
              {p.isDrawn ? (
                <div>
                  <p className="text-xs text-neutral-500 uppercase tracking-wider font-semibold mb-2">Winners</p>
                  <div className="space-y-2 max-h-32 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-neutral-200">
                    {p.winners && p.winners.length > 0 ? (
                      p.winners.map((w: any, idx: number) => (
                        <p key={`${w.id}-${idx}`} className="text-sm font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded-lg truncate">
                          {w.name}
                        </p>
                      ))
                    ) : (
                      <p className="text-sm font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded-lg truncate">
                        {p.winnerName}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => resetDraw(p.id)}
                    className="mt-3 flex items-center justify-center gap-2 w-full text-sm font-medium text-neutral-500 hover:text-neutral-800 transition-colors py-1.5 bg-neutral-50 hover:bg-neutral-100 rounded-lg"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset All Draws
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center py-4 bg-neutral-50 rounded-lg border border-dashed border-neutral-200">
                  <span className="text-neutral-400 font-medium text-sm">Not yet drawn</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {prizes.length === 0 && (
          <div className="col-span-full py-12 text-center text-neutral-500 border-2 border-dashed border-neutral-200 rounded-2xl">
            <p className="font-medium">No prizes created yet.</p>
            <p className="text-sm mt-1">Add a prize to get started.</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-neutral-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="p-6 border-b border-neutral-100">
              <h2 className="text-xl font-bold">{editingId ? 'Edit' : 'Add'} Prize</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Prize Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., iPhone 15 Pro"
                  className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Target Category</label>
                <select
                  required
                  value={formData.targetCategory}
                  onChange={e => setFormData({ ...formData, targetCategory: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="Any">Any (All Participants)</option>
                  <option value="Regular">Regular</option>
                  <option value="Senior">Senior</option>
                  <option value="VIP">VIP</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                  <option value="E">E</option>
                  <option value="F">F</option>
                  <option value="G">G</option>
                  <option value="H">H</option>
                  <option value="I">I</option>
                  <option value="J">J</option>
                </select>
                <p className="text-xs text-neutral-500 mt-1">Use "Any" to allow all categories to participate.</p>
              </div>
              <div className="pt-4 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-neutral-600 font-medium hover:bg-neutral-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
