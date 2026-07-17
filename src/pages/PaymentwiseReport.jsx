import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  Download, 
  Search, 
  Calendar,
  Filter,
  Loader2,
  Receipt,
  ChevronDown
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { getPaymentsByBusiness } from '../api/invoice';
import { getCustomersByBusiness } from '../api/customer';
import { toast } from 'react-hot-toast';
import { format, isToday, isThisMonth, isThisYear, parseISO } from 'date-fns';

const PaymentwiseReport = () => {
  const { activeBusiness } = useSelector((state) => state.business);
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [paymentsRes, customersRes] = await Promise.all([
          getPaymentsByBusiness(activeBusiness._id),
          getCustomersByBusiness(activeBusiness._id)
        ]);
        setPayments(paymentsRes.data);
        setCustomers(customersRes.data);
      } catch (err) {
        toast.error('Failed to load payment report data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [activeBusiness]);

  // Filter Logic
  const filteredPayments = payments.filter(pmt => {
    // Search filter
    const matchesSearch = (pmt.invoice?.invoiceNo || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
      (pmt.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (pmt.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    // Payment method filter
    const matchesMethod = methodFilter === 'all' || pmt.paymentMethod === methodFilter;
    
    // Customer filter
    const matchesCustomer = customerFilter === 'all' || pmt.customer?._id === customerFilter;

    // Date filter
    let matchesDate = true;
    if (pmt.date) {
      const pmtDate = parseISO(pmt.date);
      if (dateFilter === 'today') {
        matchesDate = isToday(pmtDate);
      } else if (dateFilter === 'month') {
        matchesDate = isThisMonth(pmtDate);
      } else if (dateFilter === 'year') {
        matchesDate = isThisYear(pmtDate);
      }
    }

    return matchesSearch && matchesMethod && matchesCustomer && matchesDate;
  });

  // Total Metric
  const totalAmountPaid = filteredPayments.reduce((sum, pmt) => sum + (pmt.amount || 0), 0);

  const handleExportReport = () => {
    if (filteredPayments.length === 0) {
      toast.error('No data to export');
      return;
    }

    const dataToExport = filteredPayments.map(pmt => ({
      'Payment Date': pmt.date ? format(new Date(pmt.date), 'dd MMM yyyy') : '—',
      'Invoice No': pmt.invoice?.invoiceNo || '—',
      'Customer Name': pmt.customer?.name || '—',
      'Customer Phone': pmt.customer?.phone || '—',
      'Payment Method': (pmt.paymentMethod || 'cash').toUpperCase(),
      'Amount Received (INR)': pmt.amount || 0,
      'Description/Notes': pmt.description || '—'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payments Detailed Report");
    XLSX.utils.writeFile(wb, `${activeBusiness.name}_Payments_Detailed_Report.xlsx`);
    toast.success('Report exported successfully!');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-2">
            <Receipt className="h-8 w-8 text-emerald-500" />
            Paymentwise Detail Report
          </h1>
          <p className="text-slate-400 mt-1">Review ledger payments and collections line-by-line</p>
        </div>
        <button 
          onClick={handleExportReport}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-semibold shadow-lg shadow-primary-600/20 transition-all active:scale-95"
        >
          <Download className="h-5 w-5" />
          Export to Excel
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-20">
          <Loader2 className="animate-spin h-10 w-10 text-primary-500" />
        </div>
      ) : (
        <>
          {/* Dashboard Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2 col-span-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Payments Count</span>
              <div className="text-3xl font-black text-white">{filteredPayments.length}</div>
              <p className="text-xs text-slate-400">Total payments matched</p>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2 col-span-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-emerald-400 font-bold">Total Collection</span>
              <div className="text-3xl font-black text-emerald-400">₹{totalAmountPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs text-slate-400">Cumulative cash / UPI collections</p>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="glass p-6 rounded-2xl border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filter Records
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input 
                  type="text"
                  placeholder="Search Invoice/Customer/Notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-sm text-white focus:border-primary-500 outline-none transition-all"
                />
              </div>

              {/* Payment Method Filter */}
              <div>
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all cursor-pointer"
                >
                  <option value="all">All Methods</option>
                  <option value="cash">💵 Cash</option>
                  <option value="upi">📱 UPI</option>
                </select>
              </div>

              {/* Date Filter */}
              <div>
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all cursor-pointer"
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="month">This Month</option>
                  <option value="year">This Year</option>
                </select>
              </div>

              {/* Customer Search Dropdown */}
              <div className="relative flex flex-col">
                <button
                  type="button"
                  onClick={() => setIsCustomerDropdownOpen(!isCustomerDropdownOpen)}
                  className="flex items-center justify-between w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3.5 text-sm text-white focus:border-primary-500 outline-none transition-all text-left"
                >
                  <span className="truncate">
                    {customerFilter === 'all' 
                      ? 'All Customers' 
                      : (customers.find(c => c._id === customerFilter)?.name || 'Select Customer')
                    }
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 ml-2" />
                </button>

                {isCustomerDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => {
                        setIsCustomerDropdownOpen(false);
                        setCustomerSearchTerm('');
                      }}
                    />
                    
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-20 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
                      <div className="p-2 border-b border-slate-800/80 relative">
                        <Search className="absolute left-4 top-4.5 h-3.5 w-3.5 text-slate-500" />
                        <input
                          type="text"
                          placeholder="Search customer..."
                          value={customerSearchTerm}
                          onChange={(e) => setCustomerSearchTerm(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 pl-8 pr-3 text-xs text-white focus:border-primary-500 outline-none transition-all"
                          autoFocus
                        />
                      </div>
                      
                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-800/40">
                        <button
                          type="button"
                          onClick={() => {
                            setCustomerFilter('all');
                            setIsCustomerDropdownOpen(false);
                            setCustomerSearchTerm('');
                          }}
                          className={`w-full px-4 py-2.5 text-left text-xs hover:bg-slate-800/50 transition-colors ${
                            customerFilter === 'all' ? 'text-primary-400 font-bold bg-primary-500/5' : 'text-slate-300'
                          }`}
                        >
                          All Customers
                        </button>
                        {customers
                          .filter(c => (c.name || '').toLowerCase().includes(customerSearchTerm.toLowerCase()))
                          .map(c => (
                            <button
                              key={c._id}
                              type="button"
                              onClick={() => {
                                setCustomerFilter(c._id);
                                setIsCustomerDropdownOpen(false);
                                setCustomerSearchTerm('');
                              }}
                              className={`w-full px-4 py-2.5 text-left text-xs hover:bg-slate-800/50 transition-colors truncate ${
                                customerFilter === c._id ? 'text-primary-400 font-bold bg-primary-500/5' : 'text-slate-300'
                              }`}
                            >
                              {c.name}
                            </button>
                          ))
                        }
                        {customers.filter(c => (c.name || '').toLowerCase().includes(customerSearchTerm.toLowerCase())).length === 0 && (
                          <div className="px-4 py-3 text-xs text-slate-500 text-center">
                            No customers found
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Table Area */}
          <div className="glass rounded-2xl border-slate-800 shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-900/30 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                    <th className="px-6 py-4 font-bold">Payment Date</th>
                    <th className="px-6 py-4 font-bold">Invoice No</th>
                    <th className="px-6 py-4 font-bold">Customer Name</th>
                    <th className="px-6 py-4 font-bold text-center">Payment Method</th>
                    <th className="px-6 py-4 font-bold">Notes / Description</th>
                    <th className="px-6 py-4 font-bold text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 text-slate-200">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                        No payments match your search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((pmt, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4 text-sm text-slate-400 font-medium">
                          {pmt.date ? format(new Date(pmt.date), 'dd MMM yyyy') : '—'}
                        </td>
                        <td className="px-6 py-4">
                          {pmt.invoice ? (
                            <Link to={`/invoice/${pmt.invoice._id}`} className="font-bold text-primary-400 hover:underline">
                              {pmt.invoice.invoiceNo}
                            </Link>
                          ) : '—'}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium">
                          {pmt.customer?.name || '—'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-2.5 py-1 bg-slate-850 border border-slate-800 text-xs font-bold uppercase rounded-lg text-slate-300">
                            {pmt.paymentMethod === 'cash' ? '💵 Cash' : pmt.paymentMethod === 'upi' ? '📱 UPI' : pmt.paymentMethod}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400 font-medium">
                          {pmt.description || '—'}
                        </td>
                        <td className="px-6 py-4 text-right font-black text-emerald-400">
                          ₹{(pmt.amount || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="bg-slate-900/20 px-6 py-4 border-t border-slate-800 text-slate-400 text-xs flex justify-between">
              <span>Showing {filteredPayments.length} payment lines</span>
              <span className="font-bold text-white">Filtered Collected: ₹{totalAmountPaid.toFixed(2)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PaymentwiseReport;
