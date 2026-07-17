import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  Search, 
  Calendar,
  Loader2,
  CheckCircle,
  Clock,
  IndianRupee,
  PlusCircle,
  X,
  CreditCard,
  User
} from 'lucide-react';
import { getInvoicesByBusiness, payInvoice } from '../api/invoice';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

const InvoicePayments = () => {
  const { activeBusiness } = useSelector((state) => state.business);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'paid'

  // Modal State
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentDate, setPaymentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [paymentNotes, setPaymentNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  useEffect(() => {
    fetchInvoices();
  }, [activeBusiness]);

  const handleOpenPaymentModal = (invoice) => {
    setSelectedInvoice(invoice);
    const balance = invoice.total - invoice.amountPaid;
    setPaymentAmount(balance.toFixed(2));
    setPaymentMethod('cash');
    setPaymentDate(format(new Date(), 'yyyy-MM-dd'));
    setPaymentNotes('');
  };

  const handleClosePaymentModal = () => {
    setSelectedInvoice(null);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const amount = Number(paymentAmount);
    const balance = selectedInvoice.total - selectedInvoice.amountPaid;

    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount > balance + 0.01) {
      toast.error(`Amount exceeds outstanding balance of ₹${balance.toFixed(2)}`);
      return;
    }

    setSubmitting(true);
    try {
      await payInvoice(selectedInvoice._id, {
        amountPaid: amount,
        paymentMethod,
        date: paymentDate,
        description: paymentNotes || `Payment for Invoice ${selectedInvoice.invoiceNo} [${paymentMethod.toUpperCase()}]`
      });
      toast.success(`Payment of ₹${amount.toFixed(2)} recorded for ${selectedInvoice.invoiceNo}`);
      handleClosePaymentModal();
      setLoading(true);
      await fetchInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter and split invoices
  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (inv.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTab = activeTab === 'pending' ? inv.status === 'pending' : inv.status === 'paid';
    return matchesSearch && matchesTab;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Invoice Bill Payments</h1>
          <p className="text-slate-400 mt-1">Record payments, manage outstanding receivables and clear unpaid bills</p>
        </div>
      </div>

      {/* Tabs & Search bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/30 p-2 rounded-2xl border border-slate-800">
        <div className="flex gap-1 w-full md:w-auto">
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-sm font-bold tracking-tight transition-all duration-200 ${
              activeTab === 'pending' 
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Pending Invoices
          </button>
          <button
            onClick={() => setActiveTab('paid')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-sm font-bold tracking-tight transition-all duration-200 ${
              activeTab === 'paid' 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Fully Paid
          </button>
        </div>

        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input 
            type="text"
            placeholder="Search by invoice no or customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800/80 rounded-xl py-2 pl-9 pr-4 text-sm text-white focus:border-primary-500 outline-none transition-all"
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="glass rounded-2xl border-slate-800 shadow-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-20">
            <Loader2 className="animate-spin h-10 w-10 text-primary-500" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-900/30 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                  <th className="px-6 py-4 font-bold">Invoice No</th>
                  <th className="px-6 py-4 font-bold">Customer</th>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold text-right">Total Invoice</th>
                  <th className="px-6 py-4 font-bold text-right">Paid Amount</th>
                  <th className="px-6 py-4 font-bold text-right">Outstanding</th>
                  {activeTab === 'paid' && <th className="px-6 py-4 font-bold text-center">Payment Method</th>}
                  <th className="px-6 py-4 font-bold text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-slate-200">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-20 text-center text-slate-500">
                      No {activeTab} invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const balance = inv.total - inv.amountPaid;
                    return (
                      <tr key={inv._id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="px-6 py-4">
                          <Link to={`/invoice/${inv._id}`} className="font-bold text-primary-400 hover:underline">
                            {inv.invoiceNo}
                          </Link>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-primary-400">
                              {inv.customer?.name?.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium">{inv.customer?.name || '—'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400">
                          {inv.date ? format(new Date(inv.date), 'dd MMM yyyy') : '—'}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold">
                          ₹{(inv.total || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-emerald-400">
                          ₹{(inv.amountPaid || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right font-black text-rose-400">
                          ₹{balance.toFixed(2)}
                        </td>
                        {activeTab === 'paid' && (
                          <td className="px-6 py-4 text-center">
                            <span className="px-2.5 py-1 bg-slate-800 border border-slate-700 text-xs font-bold uppercase rounded-lg text-slate-300">
                              {inv.paymentMethod || 'none'}
                            </span>
                          </td>
                        )}
                        <td className="px-6 py-4 text-right">
                          {inv.status === 'pending' ? (
                            <button
                              onClick={() => handleOpenPaymentModal(inv)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary-600/10 hover:shadow-primary-600/20 active:scale-95 transition-all"
                            >
                              <PlusCircle className="h-4 w-4" />
                              Record Payment
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                              <CheckCircle className="h-4 w-4" /> Settled
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass w-full max-w-md rounded-2xl border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 bg-slate-900/90 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40 shrink-0">
              <div className="flex items-center gap-2 text-primary-400">
                <CreditCard className="h-5 w-5" />
                <h3 className="font-bold text-white">Record Invoice Payment</h3>
              </div>
              <button 
                onClick={handleClosePaymentModal}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleRecordPayment} className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Invoice Quick Summary */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Invoice Number:</span>
                  <span className="font-bold text-white">{selectedInvoice.invoiceNo}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Customer:</span>
                  <span className="font-bold text-white flex items-center gap-1">
                    <User className="h-3 w-3 text-primary-400" /> {selectedInvoice.customer?.name}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-850 pt-2 text-sm text-slate-300">
                  <span>Outstanding Balance:</span>
                  <span className="font-black text-rose-400">₹{(selectedInvoice.total - selectedInvoice.amountPaid).toFixed(2)}</span>
                </div>
              </div>

              {/* Amount Input */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Payment Amount (INR)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-sm font-bold text-slate-500">₹</span>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="Enter amount to pay"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-8 pr-4 text-sm text-white focus:border-primary-500 outline-none transition-all font-bold"
                  />
                </div>
              </div>

              {/* Payment Method Select */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all"
                >
                  <option value="cash">💵 Cash</option>
                  <option value="upi">📱 UPI</option>
                </select>
              </div>

              {/* Date Input */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Payment Date</label>
                <input 
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all"
                />
              </div>

              {/* Notes Input */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Notes / Description (Optional)</label>
                <input 
                  type="text"
                  placeholder="e.g. Received via PhonePe"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-white focus:border-primary-500 outline-none transition-all"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClosePaymentModal}
                  className="flex-1 py-2.5 bg-slate-950 border border-slate-850 hover:bg-slate-800 rounded-xl text-sm font-semibold transition-colors text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-primary-600/20 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <Loader2 className="animate-spin h-4 w-4" />
                  ) : (
                    'Record Payment'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoicePayments;
