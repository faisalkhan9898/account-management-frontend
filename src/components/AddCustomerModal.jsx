import { useState } from 'react';
import { X, User, Phone, MapPin, Mail, Loader2, FileText } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { createCustomer } from '../api/customer';

const AddCustomerModal = ({ isOpen, onClose, businessId, onCustomerAdded }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    taxNumber: '',
    openingBalance: '',
    openingBalanceType: 'credit',
  });

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...formData,
        business: businessId,
        openingBalance: formData.openingBalance ? Number(formData.openingBalance) : 0,
      };
      const { data } = await createCustomer(payload);
      toast.success('Customer added successfully!');
      onCustomerAdded(data);
      onClose();
      setFormData({ 
        name: '', 
        phone: '', 
        email: '', 
        address: '', 
        taxNumber: '',
        openingBalance: '',
        openingBalanceType: 'credit'
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add customer');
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
          <h2 className="text-xl font-bold text-white">Add New Customer</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-800">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Customer Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                placeholder="Full Name"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                placeholder="+91 00000 00000"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Email (Optional)</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                placeholder="customer@email.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Tax / GST Number (Optional)</label>
            <div className="relative">
              <FileText className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="text"
                name="taxNumber"
                value={formData.taxNumber}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                placeholder="GSTIN (e.g. 22AAAAA1111A1Z1)"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Opening Balance</label>
              <div className="relative">
                <span className="absolute left-3 top-3 text-slate-500 font-bold text-lg">₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="openingBalance"
                  value={formData.openingBalance ?? ''}
                  onChange={handleChange}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-8 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Balance Type</label>
              <div className="grid grid-cols-2 gap-2 h-[46px]">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, openingBalanceType: 'credit' })}
                  className={`flex items-center justify-center rounded-xl border font-semibold text-sm transition-all ${
                    formData.openingBalanceType === 'credit'
                      ? 'bg-rose-500/20 border-rose-500 text-rose-400 font-bold'
                      : 'border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-300'
                  }`}
                >
                  You Get
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, openingBalanceType: 'debit' })}
                  className={`flex items-center justify-center rounded-xl border font-semibold text-sm transition-all ${
                    formData.openingBalanceType === 'debit'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 font-bold'
                      : 'border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-300'
                  }`}
                >
                  You Give
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Address (Optional)</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all outline-none"
                placeholder="City, Area"
              />
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-600/30 hover:bg-primary-500 transition-all disabled:opacity-70"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCustomerModal;
