import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Download, 
  Printer, 
  ArrowLeft, 
  Loader2,
  CheckCircle,
  FileText,
  Store,
  User
} from 'lucide-react';
import { getInvoiceById } from '../api/invoice';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const InvoiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const invoiceRef = useRef();
  
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const { data } = await getInvoiceById(id);
        setInvoice(data);
      } catch (err) {
        toast.error('Invoice not found');
        navigate('/invoices');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
  }, [id]);

  const handleDownloadPDF = async () => {
    setDownloading(true);
    const element = invoiceRef.current;
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${invoice.invoiceNo}.pdf`);
      toast.success('PDF Downloaded!');
    } catch (err) {
      toast.error('Failed to generate PDF');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin h-10 w-10 text-primary-500" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/invoices')} className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"><ArrowLeft className="h-5 w-5" /></button>
          <h1 className="text-3xl font-bold text-white tracking-tight">Invoice Details</h1>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-xl hover:text-white transition-colors"
          >
            <Printer className="h-4 w-4" /> Print
          </button>
          <button 
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-bold shadow-lg shadow-primary-600/20 hover:bg-primary-500 transition-all disabled:opacity-50"
          >
            {downloading ? <Loader2 className="animate-spin h-4 w-4" /> : <><Download className="h-4 w-4" /> Download PDF</>}
          </button>
        </div>
      </div>

      {/* Invoice Preview Card */}
      <div className="glass p-1 rounded-3xl border-slate-800 overflow-hidden shadow-2xl">
        <div ref={invoiceRef} className="bg-white text-slate-900 p-10 md:p-16 min-h-[1000px] flex flex-col">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start gap-8 border-b-2 border-slate-100 pb-10">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                  <Store className="h-7 w-7" />
                </div>
                <h2 className="text-3xl font-black tracking-tighter uppercase">{invoice.business.name}</h2>
              </div>
              <div className="text-sm text-slate-500 max-w-xs">
                <p className="font-semibold text-slate-700">{invoice.business.address}</p>
                <p>Phone: {invoice.business.phone}</p>
                {invoice.business.gstin && <p className="mt-1">GSTIN: <span className="font-bold text-slate-900">{invoice.business.gstin}</span></p>}
              </div>
            </div>
            
            <div className="text-right space-y-1">
              <h1 className="text-5xl font-black text-slate-200 tracking-tighter uppercase mb-4">Invoice</h1>
              <p className="text-sm text-slate-400 font-bold uppercase tracking-widest">Invoice No</p>
              <p className="text-xl font-black">{invoice.invoiceNo}</p>
              <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mt-4">Date</p>
              <p className="font-bold">{format(new Date(invoice.date), 'dd MMMM yyyy')}</p>
            </div>
          </div>

          {/* Billing Info */}
          <div className="grid grid-cols-2 gap-10 py-10">
            <div className="space-y-2">
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Bill To</p>
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-black">{invoice.customer.name}</p>
                  <p className="text-sm text-slate-500">{invoice.customer.phone}</p>
                  {invoice.customer.address && <p className="text-sm text-slate-500 mt-1">{invoice.customer.address}</p>}
                  {invoice.customer.taxNumber && <p className="text-sm text-slate-500 mt-1">GSTIN/Tax No: <span className="font-bold text-slate-900">{invoice.customer.taxNumber}</span></p>}
                </div>
              </div>
            </div>
            <div className="text-right space-y-2 text-sm text-slate-500">
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Payment Status</p>
              <div className={`inline-flex px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest ${
                invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}>
                {invoice.status}
              </div>
              {invoice.amountPaid !== undefined && (
                <div className="space-y-1 mt-2 text-right">
                  <p>Paid: <span className="font-bold text-slate-800">₹{invoice.amountPaid.toFixed(2)}</span></p>
                  <p>Due: <span className="font-bold text-rose-600">₹{(invoice.total - invoice.amountPaid).toFixed(2)}</span></p>
                  {invoice.amountPaid > 0 && invoice.paymentMethod && (
                    <p>Via: <span className="font-bold text-slate-800 uppercase">{invoice.paymentMethod}</span></p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="flex-1">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-slate-900">
                  <th className="py-4 text-xs font-black uppercase tracking-widest">Description</th>
                  <th className="py-4 text-xs font-black uppercase tracking-widest text-center">Qty</th>
                  <th className="py-4 text-xs font-black uppercase tracking-widest text-right">Price</th>
                  <th className="py-4 text-xs font-black uppercase tracking-widest text-right">Total</th>
                  <th className="py-4 text-xs font-black uppercase tracking-widest text-right">Discount</th>
                  <th className="py-4 text-xs font-black uppercase tracking-widest text-right">Tax</th>
                  <th className="py-4 text-xs font-black uppercase tracking-widest text-right">Net Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.items.map((item, i) => {
                  const qty = Number(item.quantity || 0);
                  const price = Number(item.price || 0);
                  const baseTotal = qty * price;
                  const discountStr = item.discountPercent > 0 
                    ? `₹${(item.discountAmount || 0).toFixed(2)} (${item.discountPercent}%)` 
                    : '—';
                  const taxStr = item.taxPercent > 0 
                    ? `₹${(item.taxAmount || 0).toFixed(2)} (${item.taxPercent}%)` 
                    : '—';
                  const netAmt = item.netAmount !== undefined ? item.netAmount : (item.amount || baseTotal);

                  return (
                    <tr key={i}>
                      <td className="py-5 font-bold text-slate-800">{item.description}</td>
                      <td className="py-5 text-center text-slate-600 font-medium">{qty}</td>
                      <td className="py-5 text-right text-slate-600 font-medium">₹{price.toFixed(2)}</td>
                      <td className="py-5 text-right text-slate-600 font-medium">₹{baseTotal.toFixed(2)}</td>
                      <td className="py-5 text-right text-slate-500 text-xs font-medium">{discountStr}</td>
                      <td className="py-5 text-right text-slate-500 text-xs font-medium">{taxStr}</td>
                      <td className="py-5 text-right font-black">₹{netAmt.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer / Totals */}
          <div className="border-t-2 border-slate-900 pt-8 mt-10">
            <div className="flex justify-end">
              <div className="w-full max-w-xs space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-slate-400 uppercase tracking-widest">Subtotal</span>
                  <span className="font-black text-slate-700">₹{invoice.subtotal.toFixed(2)}</span>
                </div>
                {invoice.totalDiscount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="font-bold text-slate-400 uppercase tracking-widest">Total Discount</span>
                    <span className="font-black text-rose-600">-₹{invoice.totalDiscount.toFixed(2)}</span>
                  </div>
                )}
                {invoice.grandTotal > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="font-bold text-slate-400 uppercase tracking-widest">Grand Total</span>
                    <span className="font-black text-slate-700">₹{invoice.grandTotal.toFixed(2)}</span>
                  </div>
                )}
                {invoice.tax > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="font-bold text-slate-400 uppercase tracking-widest">Tax Amount</span>
                    <span className="font-black text-slate-700">₹{invoice.tax.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center bg-slate-900 text-white p-4 rounded-xl">
                  <span className="font-black uppercase tracking-widest">Net Payable</span>
                  <span className="text-2xl font-black">₹{invoice.total.toFixed(2)}</span>
                </div>
                {invoice.amountPaid !== undefined && (
                  <div className="space-y-2 pt-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-bold text-slate-400 uppercase tracking-widest">Amount Paid</span>
                      <span className="font-black text-slate-700">₹{invoice.amountPaid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="font-bold text-slate-400 uppercase tracking-widest">Balance Due</span>
                      <span className="font-black text-rose-600">₹{(invoice.total - invoice.amountPaid).toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Payment History Table */}
            {invoice.payments && invoice.payments.length > 0 && (
              <div className="mt-12 pt-8 border-t-2 border-slate-100 space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Payment Ledger / History</h3>
                <div className="overflow-hidden rounded-xl border border-slate-100">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase font-black tracking-wider border-b border-slate-150">
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Method</th>
                        <th className="px-4 py-2.5">Notes</th>
                        <th className="px-4 py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {invoice.payments.map((pmt, idx) => (
                        <tr key={pmt._id || idx} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {pmt.date ? format(new Date(pmt.date), 'dd MMM yyyy') : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex px-2 py-0.5 bg-slate-100 border border-slate-200 text-[10px] font-black uppercase rounded text-slate-600">
                              {pmt.paymentMethod}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 font-medium">
                            {pmt.description || '—'}
                          </td>
                          <td className="px-4 py-3 text-right font-black text-emerald-600">
                            ₹{(pmt.amount || 0).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            <div className="mt-20 border-t border-slate-100 pt-8 flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Authorized Signatory</p>
                <div className="h-10" /> {/* Space for signature */}
                <div className="w-40 border-b-2 border-slate-200" />
              </div>
              <div className="text-right">
                <p className="text-sm font-black italic text-slate-300">Thank you for your business!</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceDetail;
