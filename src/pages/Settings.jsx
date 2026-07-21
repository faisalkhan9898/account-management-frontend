import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';
import { Store, MapPin, Phone, Hash, Loader2, Settings as SettingsIcon, Save } from 'lucide-react';
import { setActiveBusiness, setLoading, setError } from '../store/slices/businessSlice';
import { updateBusiness } from '../api/business';

const Settings = () => {
  const dispatch = useDispatch();
  const { activeBusiness } = useSelector((state) => state.business);
  const [updating, setUpdating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    gstin: '',
  });

  // Populate form with current active business details
  useEffect(() => {
    if (activeBusiness) {
      setFormData({
        name: activeBusiness.name || '',
        address: activeBusiness.address || '',
        phone: activeBusiness.phone || '',
        gstin: activeBusiness.gstin || '',
      });
    }
  }, [activeBusiness]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeBusiness?._id) return;

    setUpdating(true);
    try {
      const { data } = await updateBusiness(activeBusiness._id, formData);
      dispatch(setActiveBusiness(data));
      toast.success('Business settings updated successfully!');
    } catch (err) {
      console.error('[Settings] Update failed:', err);
      toast.error(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
          <SettingsIcon className="h-8 w-8 text-primary-500" />
          Settings
        </h1>
        <p className="text-slate-400 mt-1">Manage your shop details and business settings</p>
      </div>

      <div className="glass rounded-2xl border border-slate-800 shadow-xl overflow-hidden max-w-2xl bg-slate-900/30">
        <div className="p-6 border-b border-slate-800 bg-slate-900/50 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary-600/20 flex items-center justify-center border border-primary-500/30">
            <Store className="h-5 w-5 text-primary-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Business Information</h3>
            <p className="text-xs text-slate-400">Update the information that appears on your invoices</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Business Name</label>
              <div className="relative">
                <Store className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all outline-none"
                  placeholder="E.g. Super Mart"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all outline-none"
                  placeholder="+91 98765 43210"
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Address</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows="2"
                className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all outline-none"
                placeholder="Shop address, City, State"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">GSTIN / Tax Number (Optional)</label>
            <div className="relative">
              <Hash className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
              <input
                type="text"
                name="gstin"
                value={formData.gstin}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-800 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all outline-none"
                placeholder="e.g. 22AAAAA0000A1Z5"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-800">
            <button
              type="submit"
              disabled={updating}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-lg shadow-primary-600/20 disabled:opacity-75"
            >
              {updating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Settings;
