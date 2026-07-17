import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  ArrowLeft, 
  Phone, 
  MapPin, 
  Mail, 
  Plus, 
  Minus, 
  Calendar,
  Trash2,
  Loader2,
  FileText
} from 'lucide-react';
import { getCustomerById } from '../api/customer';
import { createTransaction, getTransactionsByCustomer, deleteTransaction } from '../api/transaction';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

const CustomerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeBusiness } = useSelector((state) => state.business);
  
  const [customer, setCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('credit'); // 'credit' = GET, 'debit' = GIVE
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [customerRes, transactionsRes] = await Promise.all([
        getCustomerById(id),
        getTransactionsByCustomer(id)
      ]);
      setCustomer(customerRes.data);
      setTransactions(transactionsRes.data);
    } catch (err) {
      toast.error('Failed to load customer data');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleTransaction = async (e) => {
    e.preventDefault();
    if (!amount || isNaN(amount)) return toast.error('Enter a valid amount');
    
    setSubmitting(true);
    try {
      await createTransaction({
        customer: id,
        business: activeBusiness._id,
        amount: Number(amount),
        type: modalType,
        description,
      });
      
      toast.success('Transaction added');
      setModalOpen(false);
      setAmount('');
      setDescription('');
      fetchData(); // Refresh data
    } catch (err) {
      toast.error('Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tId) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await deleteTransaction(tId);
      toast.success('Transaction deleted');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
    </div>
  );

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      {/* Header & Info */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="flex items-start gap-4">
          <button 
            onClick={() => navigate('/')}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">{customer.name}</h1>
            <div className="flex flex-wrap gap-4 mt-3 text-sm text-slate-400">
              <span className="flex items-center gap-1.5"><Phone className="h-4 w-4" /> {customer.phone}</span>
              {customer.email && <span className="flex items-center gap-1.5"><Mail className="h-4 w-4" /> {customer.email}</span>}
              {customer.address && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {customer.address}</span>}
              {customer.taxNumber && <span className="flex items-center gap-1.5 text-primary-400"><FileText className="h-4 w-4 text-primary-500" /> GST/Tax: <span className="font-semibold text-slate-200">{customer.taxNumber}</span></span>}
            </div>
          </div>
        </div>

        <div className="glass p-6 rounded-2xl border-slate-800 flex flex-col items-end min-w-[200px]">
          <p className="text-slate-400 text-sm font-medium">Net Balance</p>
          <h2 className={`text-3xl font-black mt-1 ${
            customer.balance > 0 ? 'text-rose-400' : customer.balance < 0 ? 'text-emerald-400' : 'text-slate-400'
          }`}>
            ₹{Math.abs(customer.balance)}
            <span className="text-xs ml-1 opacity-70 uppercase tracking-tighter">
              {customer.balance > 0 ? 'You Get' : customer.balance < 0 ? 'You Give' : 'Settled'}
            </span>
          </h2>
        </div>
      </div>

      {/* Ledger Section */}
      <div className="glass rounded-2xl border-slate-800 shadow-xl overflow-hidden flex flex-col h-[500px]">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary-500" />
            Ledger History
          </h3>
          <div className="text-xs text-slate-500 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 uppercase tracking-widest font-bold">
            Recent Entries
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-0 scrollbar-thin scrollbar-thumb-slate-800">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-900/90 backdrop-blur-md">
              <tr className="text-slate-500 text-[10px] uppercase tracking-widest font-black border-b border-slate-800">
                <th className="px-6 py-3">Date & Time</th>
                <th className="px-6 py-3">Remarks</th>
                <th className="px-6 py-3 text-rose-400 bg-rose-400/5">You Got</th>
                <th className="px-6 py-3 text-emerald-400 bg-emerald-400/5">You Gave</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/30">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-20 text-center text-slate-500 italic">
                    No transactions yet. Start recording your business!
                  </td>
                </tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-800/20 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-white">{format(new Date(t.date), 'dd MMM yyyy')}</span>
                        <span className="text-[10px] text-slate-500">{format(new Date(t.date), 'hh:mm a')}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-300 italic">
                        {t.description || '—'}
                      </span>
                    </td>
                    <td className={`px-6 py-4 font-bold text-lg ${t.type === 'credit' ? 'text-rose-400 bg-rose-400/5' : 'text-slate-700 bg-slate-800/10'}`}>
                      {t.type === 'credit' ? `₹${t.amount}` : '-'}
                    </td>
                    <td className={`px-6 py-4 font-bold text-lg ${t.type === 'debit' ? 'text-emerald-400 bg-emerald-400/5' : 'text-slate-700 bg-slate-800/10'}`}>
                      {t.type === 'debit' ? `₹${t.amount}` : '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleDelete(t._id)}
                        className="p-2 rounded-lg hover:bg-rose-500/10 text-slate-600 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Floating Action Buttons */}
        <div className="p-6 bg-slate-900/50 border-t border-slate-800 grid grid-cols-2 gap-4">
          <button 
            onClick={() => { setModalType('debit'); setModalOpen(true); }}
            className="flex items-center justify-center gap-2 py-4 bg-emerald-600/10 border border-emerald-600/30 text-emerald-400 rounded-xl font-bold hover:bg-emerald-600 hover:text-white transition-all shadow-lg shadow-emerald-900/20"
          >
            <Minus className="h-5 w-5" />
            YOU GAVE (OUT)
          </button>
          <button 
            onClick={() => { setModalType('credit'); setModalOpen(true); }}
            className="flex items-center justify-center gap-2 py-4 bg-rose-600/10 border border-rose-600/30 text-rose-400 rounded-xl font-bold hover:bg-rose-600 hover:text-white transition-all shadow-lg shadow-rose-900/20"
          >
            <Plus className="h-5 w-5" />
            YOU GOT (IN)
          </button>
        </div>
      </div>

      {/* Transaction Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="glass w-full max-w-sm rounded-2xl relative z-10 overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className={`p-6 text-white flex items-center justify-between ${modalType === 'credit' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
              <h2 className="font-bold text-xl uppercase tracking-wider">
                {modalType === 'credit' ? 'You Got Money' : 'You Gave Money'}
              </h2>
              <button onClick={() => setModalOpen(false)}><ArrowLeft className="h-6 w-6 rotate-90" /></button>
            </div>
            
            <form onSubmit={handleTransaction} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Amount</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-2xl font-bold text-slate-400">₹</span>
                  <input 
                    autoFocus
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-4 pl-10 pr-4 text-3xl font-black text-white focus:border-primary-500 outline-none"
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Remarks (Optional)</label>
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 px-4 text-sm text-white focus:border-primary-500 outline-none resize-none"
                  placeholder="E.g. Paid for snacks, Pending for rice"
                  rows="2"
                />
              </div>

              <button 
                type="submit"
                disabled={submitting}
                className={`w-full py-4 rounded-xl font-black text-white shadow-xl transition-all active:scale-95 disabled:opacity-50 ${
                  modalType === 'credit' ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-900/20' : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20'
                }`}
              >
                {submitting ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : 'SAVE TRANSACTION'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerProfile;
