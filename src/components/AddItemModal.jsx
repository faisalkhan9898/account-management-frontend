import { useState, useEffect } from 'react';
import { X, Package, DollarSign, AlignLeft, Tag, Loader2, Percent } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { createItem } from '../api/item';
import { getTaxesByBusiness } from '../api/tax';

const AddItemModal = ({ isOpen, onClose, businessId, onItemAdded }) => {
  const [loading, setLoading] = useState(false);
  const [taxes, setTaxes] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    type: 'Product',
    tax: '',
  });

  useEffect(() => {
    if (isOpen && businessId) {
      getTaxesByBusiness(businessId)
        .then(({ data }) => setTaxes(data))
        .catch(() => setTaxes([]));
    }
  }, [isOpen, businessId]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!businessId) {
      console.error('[AddItemModal] Cannot submit: businessId is missing!', businessId);
      toast.error('Failed to add item: Business ID is missing. Please refresh the page.');
      return;
    }

    setLoading(true);

    try {
      const selectedTax = taxes.find((t) => t._id === formData.tax);
      const payload = {
        ...formData,
        business: businessId,
        price: Number(formData.price),
        tax: formData.tax || null,
        taxPercentage: selectedTax ? selectedTax.rate : 0,
      };
      
      console.log('[AddItemModal] Submitting item payload:', payload);
      const { data } = await createItem(payload);
      console.log('[AddItemModal] Item created successfully:', data);
      
      toast.success('Item added successfully!');
      onItemAdded(data);
      onClose();
      setFormData({ name: '', description: '', price: '', type: 'Product', tax: '' });
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Unknown error';
      const errStatus = err.response?.status || 'NO_STATUS';
      console.error('[AddItemModal] Error adding item:', errStatus, errMsg);
      toast.error(`Failed to add item: [${errStatus}] ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="glass w-full max-w-md rounded-2xl overflow-hidden relative z-10 shadow-2xl border-slate-800 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-slate-800 shrink-0">
          <h2 className="text-xl font-bold text-white">Add New Item</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-800">
          {/* Item Name */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Item Name</label>
            <div className="relative">
              <Package className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                placeholder="Product or Service Name"
                required
              />
            </div>
          </div>

          {/* Price & Type */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Selling Price</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="price"
                  value={formData.price ?? ''}
                  onChange={handleChange}
                  onWheel={(e) => e.target.blur()}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Item Type</label>
              <div className="relative">
                <Tag className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none appearance-none"
                >
                  <option value="Product">Product</option>
                  <option value="Service">Service</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tax Dropdown */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">
              Tax <span className="text-slate-500 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <Percent className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <select
                name="tax"
                value={formData.tax}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none appearance-none"
              >
                <option value="">— No Tax —</option>
                {taxes.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.rate}%)
                  </option>
                ))}
              </select>
            </div>
            {taxes.length === 0 && (
              <p className="text-xs text-slate-500">
                No taxes found. Add taxes in Tax Master first.
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Description (Optional)</label>
            <div className="relative">
              <AlignLeft className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="3"
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none resize-none"
                placeholder="Item details..."
              />
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-600/30 hover:bg-primary-500 transition-all disabled:opacity-70"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Save Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddItemModal;
