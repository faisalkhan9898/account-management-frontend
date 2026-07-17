import React, { useState, useEffect } from 'react';
import { X, Calculator, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { updateTax } from '../api/tax';

const EditTaxModal = ({ isOpen, onClose, tax, onTaxUpdated }) => {
  const [formData, setFormData] = useState({
    name: '',
    rate: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tax && isOpen) {
      setFormData({
        name: tax.name || '',
        rate: tax.rate || '',
        description: tax.description || ''
      });
    }
  }, [tax, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const dataToSubmit = {
        ...formData,
        rate: Number(formData.rate)
      };

      const { data } = await updateTax(tax._id, dataToSubmit);
      toast.success('Tax updated successfully');
      onTaxUpdated(data);
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update tax');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass w-full max-w-md rounded-2xl border border-slate-700/50 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-500/20 rounded-xl">
              <Calculator className="h-5 w-5 text-primary-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Edit Tax</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-700/50 rounded-xl transition-colors text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar">
          <form id="edit-tax-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Tax Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g., GST 18%, SGST 9%"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Rate (%) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="e.g., 18"
                value={formData.rate ?? ''}
                onChange={(e) => setFormData({...formData, rate: e.target.value})}
                onWheel={(e) => e.target.blur()}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Description <span className="text-slate-500">(Optional)</span>
              </label>
              <textarea
                placeholder="Details about this tax..."
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows="3"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all resize-none"
              />
            </div>
          </form>
        </div>

        <div className="p-6 border-t border-slate-700/50 bg-slate-800/50 rounded-b-2xl">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-slate-600 text-slate-300 rounded-xl hover:bg-slate-700 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              form="edit-tax-form"
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl transition-colors font-medium flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditTaxModal;
