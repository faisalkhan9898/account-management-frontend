import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FileText, 
  Plus, 
  Search, 
  Calendar,
  ChevronRight,
  Loader2,
  ExternalLink,
  Download
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { getInvoicesByBusiness } from '../api/invoice';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

const Invoices = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useSelector((state) => state.business);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const { data } = await getInvoicesByBusiness(activeBusiness._id);
        setInvoices(data);
      } catch (err) {
        toast.error('Failed to load invoices');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoices();
  }, [activeBusiness]);

  const handleExport = () => {
    const dataToExport = invoices.map(inv => ({
      'Invoice No': inv.invoiceNo,
      'Customer Name': inv.customer?.name || '—',
      'Customer Phone': inv.customer?.phone || '—',
      Date: inv.date ? new Date(inv.date).toLocaleDateString() : '—',
      'Subtotal (INR)': inv.subtotal || 0,
      'Discount (INR)': inv.totalDiscount || 0,
      'Tax Amount (INR)': inv.tax || 0,
      'Net Payable (INR)': inv.total || 0,
      'Amount Paid (INR)': inv.amountPaid || 0,
      'Balance Due (INR)': inv.status === 'paid' ? 0 : Math.max(0, Number(((inv.total || 0) - (inv.amountPaid || 0)).toFixed(2))),
      Status: inv.status ? inv.status.toUpperCase() : 'PENDING',
      'Payment Method': inv.paymentMethod ? inv.paymentMethod.toUpperCase() : 'NONE'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Invoices");
    XLSX.writeFile(wb, `${activeBusiness.name}_Invoices.xlsx`);
    toast.success('Excel exported successfully!');
  };

  const filteredInvoices = invoices.filter(inv => 
    inv.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (inv.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Invoices</h1>
          <p className="text-slate-400 mt-1">Generate and manage your business bills</p>
        </div>
        <Link 
          to="/create-invoice"
          className="flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-semibold shadow-lg shadow-primary-600/20 transition-all active:scale-95"
        >
          <Plus className="h-5 w-5" />
          Create Invoice
        </Link>
      </div>

      <div className="glass rounded-2xl border-slate-800 shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-slate-950 border border-slate-800 text-sm font-medium text-slate-300 hover:text-white rounded-xl transition-colors"
            >
              <Download className="h-4 w-4" /> Export to Excel
            </button>
          </div>
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
            <input 
              type="text"
              placeholder="Search by invoice no or customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:border-primary-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-900/30 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-semibold">Invoice No</th>
                <th className="px-6 py-4 font-semibold">Customer</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Amount</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-20 text-center text-slate-500">
                    <Loader2 className="animate-spin h-8 w-8 mx-auto mb-2 text-primary-500" />
                    Loading invoices...
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-20 text-center text-slate-500">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <span className="font-bold text-white tracking-tight">{inv.invoiceNo}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-primary-400">
                          {inv.customer?.name?.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm text-slate-200">{inv.customer?.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-sm">
                      {format(new Date(inv.date), 'dd MMM yyyy')}
                    </td>
                    <td className="px-6 py-4 font-black text-white">
                      ₹{inv.total}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest ${
                        inv.status === 'paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/invoice/${inv._id}`}
                        className="p-2 rounded-lg hover:bg-primary-500/10 text-slate-500 hover:text-primary-400 transition-colors inline-block"
                      >
                        <ExternalLink className="h-5 w-5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Invoices;
