import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  Download, 
  Search, 
  Calendar,
  Filter,
  Loader2,
  Layers,
  ChevronDown
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { getInvoicesByBusiness } from '../api/invoice';
import { getCustomersByBusiness } from '../api/customer';
import { toast } from 'react-hot-toast';
import { format, isToday, isThisMonth, isThisYear, parseISO } from 'date-fns';

const ItemwiseReport = () => {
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

  // Flatten invoices to items list for filtering
  const allItemLines = [];
  invoices.forEach(inv => {
    if (inv.items && inv.items.length > 0) {
      inv.items.forEach(item => {
        allItemLines.push({
          ...item,
          invoiceId: inv._id,
          invoiceNo: inv.invoiceNo,
          invoiceDate: inv.date,
          invoiceStatus: inv.status,
          invoiceTotal: inv.total,
          customer: inv.customer // contains full customer details now
        });
      });
    }
  });

  // Filter Logic
  const filteredItemLines = allItemLines.filter(line => {
    // Search filter
    const matchesSearch = line.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (line.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (line.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    // Status filter
    const matchesStatus = statusFilter === 'all' || line.invoiceStatus === statusFilter;
    
    // Customer filter
    const matchesCustomer = customerFilter === 'all' || line.customer?._id === customerFilter;

    // Date filter
    let matchesDate = true;
    if (line.invoiceDate) {
      const invDate = parseISO(line.invoiceDate);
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

  // Calculations
  const totalQty = filteredItemLines.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const totalGrossAmount = filteredItemLines.reduce((sum, item) => sum + ((item.quantity || 0) * (item.price || 0)), 0);
  const totalDiscountAmt = filteredItemLines.reduce((sum, item) => sum + (item.discountAmount || 0), 0);
  const totalTaxAmt = filteredItemLines.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
  const totalNetAmt = filteredItemLines.reduce((sum, item) => sum + (item.netAmount || 0), 0);

  const handleExportReport = () => {
    if (filteredItemLines.length === 0) {
      toast.error('No data to export');
      return;
    }

    const dataToExport = filteredItemLines.map(line => ({
      'Invoice No': line.invoiceNo,
      'Invoice Date': line.invoiceDate ? format(new Date(line.invoiceDate), 'dd MMM yyyy') : '—',
      'Invoice Status': (line.invoiceStatus || 'pending').toUpperCase(),
      'Item Description': line.description || '—',
      'Quantity': line.quantity || 0,
      'Unit Price (INR)': line.price || 0,
      'Gross Amount (INR)': (line.quantity || 0) * (line.price || 0),
      'Discount (%)': line.discountPercent || 0,
      'Discount Amount (INR)': line.discountAmount || 0,
      'Tax (%)': line.taxPercent || 0,
      'Tax Amount (INR)': line.taxAmount || 0,
      'Net Amount (INR)': line.netAmount || 0,
      
      // Customer Master Details
      'Customer Name': line.customer?.name || '—',
      'Customer Phone': line.customer?.phone || '—',
      'Customer Email': line.customer?.email || '—',
      'Customer Address': line.customer?.address || '—',
      'Customer GSTIN/Tax No': line.customer?.taxNumber || '—',
      'Customer Current Balance (INR)': line.customer?.balance || 0,
      'Customer Opening Balance (INR)': line.customer?.openingBalance || 0
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Itemwise Detailed Report");
    XLSX.utils.writeFile(wb, `${activeBusiness.name}_Itemwise_Detailed_Report.xlsx`);
    toast.success('Report exported successfully!');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="h-8 w-8 text-primary-500" />
            Itemwise Invoice Report
          </h1>
          <p className="text-slate-400 mt-1">Review sales performance and billing item by item</p>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Total Qty Sold</span>
              <div className="text-3xl font-black text-white">{totalQty}</div>
              <p className="text-xs text-slate-400">Total item units billed</p>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-primary-400">Gross Sales</span>
              <div className="text-3xl font-black text-primary-400">₹{totalGrossAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs text-slate-400">Pre-discount item values</p>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-rose-450">Discounts Given</span>
              <div className="text-3xl font-black text-rose-400">₹{totalDiscountAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs text-slate-400">Cumulative items discount</p>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-amber-500">Taxes Collected</span>
              <div className="text-3xl font-black text-amber-500">₹{totalTaxAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs text-slate-400">Tax components on items</p>
            </div>

            <div className="glass p-6 rounded-2xl border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest text-emerald-400">Net Sales</span>
              <div className="text-3xl font-black text-emerald-400">₹{totalNetAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs text-slate-400">Actual receivable amount</p>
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
                  placeholder="Search Invoice/Customer/Item..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-sm text-white focus:border-primary-500 outline-none transition-all"
                />
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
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
                    <th className="px-6 py-4 font-bold">Invoice No</th>
                    <th className="px-6 py-4 font-bold">Date</th>
                    <th className="px-6 py-4 font-bold">Customer Name</th>
                    <th className="px-6 py-4 font-bold">Item Description</th>
                    <th className="px-6 py-4 font-bold text-center">Qty</th>
                    <th className="px-6 py-4 font-bold text-right">Unit Price</th>
                    <th className="px-6 py-4 font-bold text-right">Discount</th>
                    <th className="px-6 py-4 font-bold text-right">Tax</th>
                    <th className="px-6 py-4 font-bold text-right">Net Amount</th>
                    <th className="px-6 py-4 font-bold text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 text-slate-200">
                  {filteredItemLines.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="px-6 py-12 text-center text-slate-500">
                        No transactions match your search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredItemLines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4">
                          <Link to={`/invoice/${line.invoiceId}`} className="font-bold text-primary-400 hover:underline">
                            {line.invoiceNo}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400">
                          {line.invoiceDate ? format(new Date(line.invoiceDate), 'dd MMM yyyy') : '—'}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium">
                          {line.customer?.name || '—'}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-white">
                          {line.description || '—'}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold">
                          {line.quantity || 0}
                        </td>
                        <td className="px-6 py-4 text-right text-sm">
                          ₹{(line.price || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right text-xs text-rose-455">
                          {line.discountPercent > 0 ? `-₹${(line.discountAmount || 0).toFixed(2)} (${line.discountPercent}%)` : '—'}
                        </td>
                        <td className="px-6 py-4 text-right text-xs text-slate-400">
                          {line.taxPercent > 0 ? `₹${(line.taxAmount || 0).toFixed(2)} (${line.taxPercent}%)` : '—'}
                        </td>
                        <td className="px-6 py-4 text-right font-black text-white">
                          ₹{(line.netAmount || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            line.invoiceStatus === 'paid' 
                              ? 'bg-emerald-500/10 text-emerald-400' 
                              : 'bg-rose-500/10 text-rose-400'
                          }`}>
                            {line.invoiceStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="bg-slate-900/20 px-6 py-4 border-t border-slate-800 text-slate-400 text-xs flex justify-between">
              <span>Showing {filteredItemLines.length} item lines</span>
              <span className="font-bold text-white">Filtered Net Sales: ₹{totalNetAmt.toFixed(2)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ItemwiseReport;
