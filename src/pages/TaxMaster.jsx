import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Calculator, 
  Plus,
  Search,
  MoreVertical,
  Edit2,
  Trash2,
  Download
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { getTaxesByBusiness, deleteTax } from '../api/tax';
import AddTaxModal from '../components/AddTaxModal';
import EditTaxModal from '../components/EditTaxModal';
import { toast } from 'react-hot-toast';

const TaxMaster = () => {
  const { activeBusiness } = useSelector((state) => state.business);
  const [taxes, setTaxes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedTax, setSelectedTax] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdownId, setOpenDropdownId] = useState(null);

  const fetchTaxes = async () => {
    if (!activeBusiness?._id) return;
    try {
      setLoading(true);
      const { data } = await getTaxesByBusiness(activeBusiness._id);
      setTaxes(data);
    } catch (err) {
      toast.error('Failed to fetch taxes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaxes();
  }, [activeBusiness]);

  useEffect(() => {
    const handleClickOutside = () => setOpenDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleEditClick = (tax) => {
    setSelectedTax(tax);
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this tax?')) {
      try {
        await deleteTax(id);
        setTaxes(taxes.filter(t => t._id !== id));
        toast.success('Tax deleted successfully');
      } catch (error) {
        toast.error('Failed to delete tax');
      }
    }
  };

  const handleTaxAdded = (newTax) => {
    setTaxes([newTax, ...taxes]);
  };

  const handleTaxUpdated = (updatedTax) => {
    setTaxes(taxes.map(t => t._id === updatedTax._id ? updatedTax : t));
  };

  const handleExport = () => {
    const dataToExport = taxes.map(t => ({
      'Tax Name': t.name,
      'Rate (%)': t.rate,
      Description: t.description || '—',
      'Date Created': t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '—'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Taxes");
    XLSX.writeFile(wb, `${activeBusiness.name}_Taxes.xlsx`);
    toast.success('Excel exported successfully!');
  };

  const filteredTaxes = taxes.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <Calculator className="h-8 w-8 text-primary-500" />
            Tax Master
          </h1>
          <p className="text-slate-400 mt-1">Manage your tax rates and categories</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl font-medium transition-colors shadow-lg shadow-primary-600/20"
        >
          <Plus className="h-5 w-5" />
          Add New Tax
        </button>
      </div>

      <div className="glass rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/50">
          <div className="flex items-center gap-4">
            <button 
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-slate-950 border border-slate-800 text-sm font-medium text-slate-300 hover:text-white rounded-xl transition-colors"
            >
              <Download className="h-4 w-4" /> Export to Excel
            </button>
          </div>
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-500" />
            <input 
              type="text"
              placeholder="Search taxes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[250px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/80 border-b border-slate-800">
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Name</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Rate (%)</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Description</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan="4" className="px-6 py-10 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      Loading taxes...
                    </div>
                  </td>
                </tr>
              ) : filteredTaxes.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-12 w-12 rounded-full bg-slate-800/50 flex items-center justify-center mb-3">
                        <Calculator className="h-6 w-6 text-slate-500" />
                      </div>
                      <p className="text-slate-300 font-medium">No taxes found</p>
                      <p className="text-slate-500 text-sm mt-1">
                        {searchQuery ? "Try adjusting your search" : "Click 'Add New Tax' to get started"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTaxes.map((tax) => (
                  <tr key={tax._id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <span className="font-semibold text-white">{tax.name}</span>
                    </td>
                    <td className="px-6 py-4 text-emerald-400 font-bold">
                      {tax.rate}%
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-sm">
                      {tax.description || '-'}
                    </td>
                    <td className="px-6 py-4 text-right relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownId(openDropdownId === tax._id ? null : tax._id);
                        }}
                        className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                      >
                        <MoreVertical className="h-5 w-5" />
                      </button>

                      {openDropdownId === tax._id && (
                        <div 
                          className="absolute right-10 top-12 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden py-1 animate-in zoom-in-95 duration-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button 
                            onClick={() => {
                              setOpenDropdownId(null);
                              handleEditClick(tax);
                            }}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:text-white hover:bg-slate-700/50 transition-colors w-full text-left"
                          >
                            <Edit2 className="h-4 w-4" />
                            Edit Tax
                          </button>
                          <button 
                            onClick={() => {
                              setOpenDropdownId(null);
                              handleDelete(tax._id);
                            }}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors w-full text-left"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete Tax
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddTaxModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        businessId={activeBusiness?._id}
        onTaxAdded={handleTaxAdded}
      />
      
      <EditTaxModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedTax(null);
        }}
        tax={selectedTax}
        onTaxUpdated={handleTaxUpdated}
      />
    </div>
  );
};

export default TaxMaster;
