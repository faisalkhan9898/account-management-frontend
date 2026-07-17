import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Users, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Search, 
  Plus,
  ExternalLink,
  Edit2,
  Trash2,
  MoreVertical
} from 'lucide-react';
import { getCustomersByBusiness, deleteCustomer } from '../api/customer';
import { getDashboardStats } from '../api/report';
import AddCustomerModal from '../components/AddCustomerModal';
import EditCustomerModal from '../components/EditCustomerModal';
import { toast } from 'react-hot-toast';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import * as XLSX from 'xlsx';
import { Download, ChevronDown } from 'lucide-react';

const Dashboard = () => {
  const { activeBusiness } = useSelector((state) => state.business);
  const [customers, setCustomers] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('all');
  const [openDropdownId, setOpenDropdownId] = useState(null);

  const fetchData = async () => {
    if (!activeBusiness?._id) return;
    try {
      const [customersRes, statsRes] = await Promise.all([
        getCustomersByBusiness(activeBusiness._id),
        getDashboardStats(activeBusiness._id)
      ]);
      setCustomers(customersRes.data);
      setChartData(statsRes.data);
    } catch (err) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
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
      Balance: c.balance,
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

  const stats = [
    { 
      label: 'Total Customers', 
      value: customers.length, 
      icon: Users, 
      color: 'bg-blue-500/10 text-blue-500' 
    },
    { 
      label: 'You will Give', 
      value: `₹${customers.reduce((acc, curr) => curr.balance < 0 ? acc + Math.abs(curr.balance) : acc, 0)}`, 
      icon: ArrowUpRight, 
      color: 'bg-emerald-500/10 text-emerald-500' 
    },
    { 
      label: 'You will Get', 
      value: `₹${customers.reduce((acc, curr) => curr.balance > 0 ? acc + curr.balance : acc, 0)}`, 
      icon: ArrowDownLeft, 
      color: 'bg-rose-500/10 text-rose-500' 
    },
  ];

  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.phone.includes(searchQuery) ||
      (c.taxNumber && c.taxNumber.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesDropdown = selectedCustomerId === 'all' || c._id === selectedCustomerId;
    
    return matchesSearch && matchesDropdown;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard</h1>
          <p className="text-slate-400 mt-1">Manage your customers and transactions</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-semibold shadow-lg shadow-primary-600/20 transition-all active:scale-95"
        >
          <Plus className="h-5 w-5" />
          Add Customer
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="glass p-6 rounded-2xl border-slate-800 shadow-xl group hover:border-primary-500/50 transition-colors">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div className="h-2 w-2 rounded-full bg-slate-700 group-hover:bg-primary-500 transition-colors" />
            </div>
            <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
            <h2 className="text-2xl font-bold text-white mt-1">{stat.value}</h2>
          </div>
        ))}
      </div>

      {/* Analytics Chart */}
      <div className="glass p-8 rounded-2xl border-slate-800 shadow-xl">
        <h3 className="text-xl font-bold text-white mb-6">Business Performance</h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 12 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#0f172a', 
                  borderColor: '#1e293b',
                  borderRadius: '12px',
                  color: '#fff'
                }}
                itemStyle={{ fontSize: '12px' }}
              />
              <Bar dataKey="credit" name="Cash In" fill="#fb7185" radius={[4, 4, 0, 0]} />
              <Bar dataKey="debit" name="Cash Out" fill="#34d399" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Customers List Section */}
      <div className="glass rounded-2xl border-slate-800 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-bold text-white">Customers</h3>
            <button 
              onClick={handleExport}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-800 text-xs font-bold text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" /> Export Excel
            </button>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-lg">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
              <input 
                type="text"
                placeholder="Search by name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:border-primary-500 outline-none transition-all"
              />
            </div>
            <div className="relative w-full sm:w-48">
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-2.5 pl-3 pr-10 text-sm text-slate-300 focus:outline-none focus:border-primary-500 transition-all cursor-pointer appearance-none"
              >
                <option value="all">All Customers</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-3.5 h-4 w-4 text-slate-500 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto min-h-[250px]">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-900/30 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Name</th>
                <th className="px-6 py-4 font-semibold">Contact</th>
                <th className="px-6 py-4 font-semibold">GSTIN / Tax No</th>
                <th className="px-6 py-4 font-semibold">Balance</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      Loading customers...
                    </div>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                    No customers found. Click "Add Customer" to get started.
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

export default Dashboard;
