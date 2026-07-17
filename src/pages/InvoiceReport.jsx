import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  Download, 
  Search, 
  Calendar,
  Filter,
  Loader2,
  CheckCircle,
  Clock,
  FileText,
  Tag,
  Percent,
  ChevronDown
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { getInvoicesByBusiness } from '../api/invoice';
import { getCustomersByBusiness } from '../api/customer';
import { toast } from 'react-hot-toast';
import { format, isToday, isThisMonth, isThisYear, parseISO } from 'date-fns';

const InvoiceReport = () => {
  const { activeBusiness } = useSelector((state) => state.business);
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [invoicesRes, customersRes] = await Promise.all([
          getInvoicesByBusiness(activeBusiness._id),
          getCustomersByBusiness(activeBusiness._id)
        ]);
        setInvoices(invoicesRes.data);
        setCustomers(customersRes.data);
      } catch (err) {
        toast.error('Failed to load report data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [activeBusiness]);

  // Calculations
  const stats = invoices.reduce((acc, inv) => {
    const total = inv.total || 0;
    const paid = inv.amountPaid || 0;
    const discount = inv.totalDiscount || 0;
    const tax = inv.tax || 0;
    const due = total - paid;

    acc.totalInvoiced += total;
    acc.totalPaid += paid;
    acc.totalDue += due;
    acc.totalDiscount += discount;
    acc.totalTax += tax;
    
    return acc;
  }, {
    totalInvoiced: 0,
    totalPaid: 0,
    totalDue: 0,
    totalDiscount: 0,
    totalTax: 0
  });

  const collectionRate = stats.totalInvoiced > 0 
    ? (stats.totalPaid / stats.totalInvoiced) * 100 
    : 0;

  // Filter Logic
  const filteredInvoices = invoices.filter(inv => {
    // Search filter
    const matchesSearch = inv.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (inv.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    // Status filter
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    
    // Customer filter
    const matchesCustomer = customerFilter === 'all' || inv.customer?._id === customerFilter;

    // Date filter
    let matchesDate = true;
    if (inv.date) {
      const invDate = parseISO(inv.date);
      if (dateFilter === 'today') {
        matchesDate = isToday(invDate);
      } else if (dateFilter === 'month') {
        matchesDate = isThisMonth(invDate);
      } else if (dateFilter === 'year') {
        matchesDate = isThisYear(invDate);
      }
    }

    return matchesSearch && matchesStatus && matchesCustomer && matchesDate;
  });

  const handleExportReport = () => {
    if (filteredInvoices.length === 0) {
      toast.error('No data to export');
      return;
    }

    const dataToExport = filteredInvoices.map(inv => ({
      'Invoice No': inv.invoiceNo,
      'Customer Name': inv.customer?.name || '—',
      Date: inv.date ? format(new Date(inv.date), 'dd MMM yyyy') : '—',
      'Subtotal (INR)': inv.subtotal || 0,
      'Discount (INR)': inv.totalDiscount || 0,
      'Tax Amount (INR)': inv.tax || 0,
      'Net Total (INR)': inv.total || 0,
      'Amount Paid (INR)': inv.amountPaid || 0,
      'Balance Due (INR)': inv.status === 'paid' ? 0 : Math.max(0, Number(((inv.total || 0) - (inv.amountPaid || 0)).toFixed(2))),
      Status: (inv.status || 'pending').toUpperCase(),
      'Payment Method': (inv.paymentMethod || 'none').toUpperCase()
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Detailed Invoice Report");
    XLSX.writeFile(wb, `${activeBusiness.name}_Detailed_Invoice_Report.xlsx`);
    toast.success('Report exported successfully!');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Invoice Detailed Report</h1>
          <p className="text-slate-400 mt-1">Analyze and review billing performance and receivables</p>
        </div>
        <button 
          onClick={handleExportReport}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-semibold shadow-lg shadow-primary-600/20 transition-all active:scale-95"
        >
          <Download className="h-5 w-5" />
          Export Report to Excel
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-20">
          <Loader2 className="animate-spin h-10 w-10 text-primary-500" />
        </div>
      ) : (
        <>
          {/* Dashboard Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Total Sales (Invoiced)</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-white">₹{stats.totalInvoiced.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <p className="text-xs text-slate-400">Gross billing across {invoices.length} invoices</p>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-emerald-400">Total Collected</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-400">₹{stats.totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-emerald-400 h-1.5 rounded-full" style={{ width: `${Math.min(collectionRate, 100)}%` }} />
                </div>
                <span className="text-xs font-bold text-emerald-400">{collectionRate.toFixed(0)}%</span>
              </div>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-rose-400">Outstanding (Receivables)</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-rose-400">₹{stats.totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <p className="text-xs text-slate-400">Pending payment balance</p>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-primary-400">Tax & Discounts</span>
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-slate-300">Tax: <span className="text-white font-bold">₹{stats.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></span>
                <span className="text-sm font-semibold text-slate-300">Discount: <span className="text-white font-bold">₹{stats.totalDiscount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></span>
              </div>
            </div>
          </div>

          {/* Interactive Filters bar */}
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
                  placeholder="Search Invoice No/Customer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-sm text-white focus:border-primary-500 outline-none transition-all"
                />
              </div>

              {/* Status Filter */}
              <div className="flex flex-col">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all"
                >
                  <option value="all">All Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

              {/* Date Filter */}
              <div className="flex flex-col">
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all"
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
                    {/* Overlay to close on click outside */}
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => {
                        setIsCustomerDropdownOpen(false);
                        setCustomerSearchTerm('');
                      }}
                    />
                    
                    {/* Dropdown Menu */}
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-20 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
                      {/* Search box inside dropdown */}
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
                      
                      {/* Customer List */}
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

          {/* Detailed Reports Table */}
          <div className="glass rounded-2xl border-slate-800 shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-900/30 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                    <th className="px-6 py-4 font-bold">Invoice No</th>
                    <th className="px-6 py-4 font-bold">Customer</th>
                    <th className="px-6 py-4 font-bold">Date</th>
                    <th className="px-6 py-4 font-bold text-right">Subtotal</th>
                    <th className="px-6 py-4 font-bold text-right">Discount</th>
                    <th className="px-6 py-4 font-bold text-right">Tax</th>
                    <th className="px-6 py-4 font-bold text-right">Net Total</th>
                    <th className="px-6 py-4 font-bold text-right">Amount Paid</th>
                    <th className="px-6 py-4 font-bold text-right">Balance Due</th>
                    <th className="px-6 py-4 font-bold text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 text-slate-200">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="px-6 py-12 text-center text-slate-500">
                        No transactions match your search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const total = inv.total || 0;
                      const paid = inv.amountPaid || 0;
                      const balance = total - paid;
                      
                      return (
                        <tr key={inv._id} className="hover:bg-slate-800/20 transition-colors">
                          <td className="px-6 py-4">
                            <Link to={`/invoice/${inv._id}`} className="font-bold text-primary-400 hover:underline">
                              {inv.invoiceNo}
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-sm font-medium">
                            {inv.customer?.name || '—'}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">
                            {inv.date ? format(new Date(inv.date), 'dd MMM yyyy') : '—'}
                          </td>
                          <td className="px-6 py-4 text-right text-sm">
                            ₹{(inv.subtotal || 0).toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-right text-xs text-slate-400">
                            {inv.totalDiscount > 0 ? `-₹${inv.totalDiscount.toFixed(2)}` : '—'}
                          </td>
                          <td className="px-6 py-4 text-right text-xs text-slate-400">
                            {inv.tax > 0 ? `₹${inv.tax.toFixed(2)}` : '—'}
                          </td>
                          <td className="px-6 py-4 text-right font-black text-white">
                            ₹{total.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-emerald-400 text-sm">
                            ₹{paid.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-rose-400 text-sm">
                            {balance > 0.01 ? `₹${balance.toFixed(2)}` : '—'}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              inv.status === 'paid' 
                                ? 'bg-emerald-500/10 text-emerald-400' 
                                : 'bg-rose-500/10 text-rose-400'
                            }`}>
                              {inv.status === 'paid' ? (
                                <><CheckCircle className="h-3 w-3" /> Paid</>
                              ) : (
                                <><Clock className="h-3 w-3" /> Pending</>
                              )}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {/* Table Footer */}
            <div className="bg-slate-900/20 px-6 py-4 border-t border-slate-800 text-slate-400 text-xs flex justify-between">
              <span>Showing {filteredInvoices.length} of {invoices.length} Invoices</span>
              <span className="font-bold text-white">Filtered Sales: ₹{filteredInvoices.reduce((sum, i) => sum + i.total, 0).toFixed(2)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default InvoiceReport;
