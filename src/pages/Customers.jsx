import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  Search, 
  Plus,
  ExternalLink,
  Users,
  Edit2,
  Trash2,
  MoreVertical,
  ChevronDown
} from 'lucide-react';
import { getCustomersByBusiness, deleteCustomer } from '../api/customer';
import AddCustomerModal from '../components/AddCustomerModal';
import EditCustomerModal from '../components/EditCustomerModal';
import { toast } from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';

const Customers = () => {
  const { activeBusiness } = useSelector((state) => state.business);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('all');
  const [openDropdownId, setOpenDropdownId] = useState(null);

  const fetchCustomers = async () => {
    if (!activeBusiness?._id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const { data } = await getCustomersByBusiness(activeBusiness._id);
      setCustomers(data);
    } catch (err) {
      console.error('[Customers] Fetch error:', err.response?.status, err.response?.data);
      toast.error(err.response?.data?.message || 'Failed to fetch customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [activeBusiness]);

  useEffect(() => {
    const handleClickOutside = () => setOpenDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleExport = () => {
    const dataToExport = customers.map(c => ({
      Name: c.name,
      Phone: c.phone,
      'Tax Number (GST)': c.taxNumber || '—',
      'Debit Balance (Get)': c.balance > 0 ? c.balance : 0,
      'Credit Balance (Give)': c.balance < 0 ? Math.abs(c.balance) : 0,
      'Net Balance': c.balance === 0 ? 'Settled' : `₹${Math.abs(c.balance)}`,
      Status: c.balance > 0 ? 'You Get' : c.balance < 0 ? 'You Give' : 'Settled'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Customers");
    XLSX.writeFile(wb, `${activeBusiness.name}_Customers.xlsx`);
    toast.success('Excel exported!');
  };

  const handleEditClick = (customer) => {
    setSelectedCustomer(customer);
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this customer? This will NOT delete their transactions unless you delete those separately.')) {
      try {
        await deleteCustomer(id);
        setCustomers(customers.filter(c => c._id !== id));
        toast.success('Customer deleted successfully');
      } catch (error) {
        toast.error('Failed to delete customer');
      }
    }
  };

  const handleCustomerUpdated = (updatedCustomer) => {
    setCustomers(customers.map(c => c._id === updatedCustomer._id ? updatedCustomer : c));
  };

  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.phone.includes(searchQuery) ||
      (c.taxNumber && c.taxNumber.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesDropdown = selectedCustomerId === 'all' || c._id === selectedCustomerId;
    
    return matchesSearch && matchesDropdown;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="h-8 w-8 text-primary-500" />
            Customers Directory
          </h1>
          <p className="text-slate-400 mt-1">Manage your clients and their balances</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl font-medium transition-colors shadow-lg shadow-primary-600/20"
        >
          <Plus className="h-5 w-5" />
          Add New Customer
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
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-lg">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-500" />
              <input 
                type="text"
                placeholder="Search by name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
              />
            </div>
            <div className="relative w-full sm:w-48">
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-3 pr-10 text-sm text-slate-300 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all cursor-pointer appearance-none"
              >
                <option value="all">All Customers</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-2.5 h-4 w-4 text-slate-500 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto min-h-[250px]">
          <table className="w-full text-left border-collapse">
            <thead>
               <tr className="bg-slate-900/80 border-b border-slate-800">
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Name</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Contact</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">GSTIN / Tax No</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Debit Balance (Get)</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Credit Balance (Give)</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Net Balance</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-10 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      Loading customers...
                    </div>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-12 w-12 rounded-full bg-slate-800/50 flex items-center justify-center mb-3">
                        <Users className="h-6 w-6 text-slate-500" />
                      </div>
                      <p className="text-slate-300 font-medium">No customers found</p>
                      <p className="text-slate-500 text-sm mt-1">
                        {searchQuery ? "Try adjusting your search" : "Click 'Add New Customer' to get started"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer._id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <Link to={`/customer/${customer._id}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                        <div className="h-10 w-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-primary-400 font-bold">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-semibold text-white">{customer.name}</span>
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-sm">
                      {customer.phone}
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-sm font-semibold">
                      {customer.taxNumber || '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-300 font-medium text-sm">
                      {customer.balance > 0 ? `₹${customer.balance}` : '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-300 font-medium text-sm">
                      {customer.balance < 0 ? `₹${Math.abs(customer.balance)}` : '—'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-bold ${
                        customer.balance > 0 ? 'text-rose-400' : customer.balance < 0 ? 'text-emerald-400' : 'text-slate-400'
                      }`}>
                        {customer.balance === 0 ? 'Settled' : `₹${Math.abs(customer.balance)}`}
                        {customer.balance > 0 && <span className="text-[10px] ml-1 opacity-70">GET</span>}
                        {customer.balance < 0 && <span className="text-[10px] ml-1 opacity-70">GIVE</span>}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownId(openDropdownId === customer._id ? null : customer._id);
                        }}
                        className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                      >
                        <MoreVertical className="h-5 w-5" />
                      </button>

                      {openDropdownId === customer._id && (
                        <div 
                          className="absolute right-10 top-12 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden py-1 animate-in zoom-in-95 duration-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Link 
                            to={`/customer/${customer._id}`} 
                            className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:text-white hover:bg-slate-700/50 transition-colors w-full text-left"
                            onClick={() => setOpenDropdownId(null)}
                          >
                            <ExternalLink className="h-4 w-4" />
                            View Profile
                          </Link>
                          <button 
                            onClick={() => {
                              setOpenDropdownId(null);
                              handleEditClick(customer);
                            }}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:text-white hover:bg-slate-700/50 transition-colors w-full text-left"
                          >
                            <Edit2 className="h-4 w-4" />
                            Edit Details
                          </button>
                          <button 
                            onClick={() => {
                              setOpenDropdownId(null);
                              handleDelete(customer._id);
                            }}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors w-full text-left"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete Customer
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

      <AddCustomerModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        businessId={activeBusiness?._id}
        onCustomerAdded={(newCustomer) => setCustomers([newCustomer, ...customers])}
      />
      <EditCustomerModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedCustomer(null);
        }}
        customer={selectedCustomer}
        onCustomerUpdated={handleCustomerUpdated}
      />
    </div>
  );
};

export default Customers;
