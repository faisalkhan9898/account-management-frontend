import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  User,
  Percent,
  Loader2,
  Package,
  ChevronDown,
  Lock,
  CreditCard,
  CheckCircle,
  Check,
  QrCode,
  Wifi,
  Building,
} from 'lucide-react';
import { getCustomersByBusiness } from '../api/customer';
import { getItemsByBusiness } from '../api/item';
import { createInvoice } from '../api/invoice';
import { toast } from 'react-hot-toast';

const CreateInvoice = () => {
  const navigate = useNavigate();
  const { activeBusiness } = useSelector((state) => state.business);

  const [customers, setCustomers] = useState([]);
  const [masterItems, setMasterItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    customer: '',
    items: [{ description: '', quantity: 1, price: 0, itemId: '', discountPercent: 0, taxPercent: 0 }],
    tax: 0,
    status: 'pending',
  });

  // Payment Receipt States
  const [paymentType, setPaymentType] = useState('unpaid'); // 'unpaid', 'partial', 'full'
  const [customAmountReceived, setCustomAmountReceived] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash', 'upi'


  // ── Fetch customers and master items ─────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [custRes, itemRes] = await Promise.all([
          getCustomersByBusiness(activeBusiness._id),
          getItemsByBusiness(activeBusiness._id),
        ]);
        setCustomers(custRes.data);
        setMasterItems(itemRes.data);
      } catch {
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    if (activeBusiness?._id) fetchData();
  }, [activeBusiness]);

  // ── Item row helpers ─────────────────────────────────────────────────────
  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { description: '', quantity: 1, price: 0, itemId: '', discountPercent: 0, taxPercent: 0 }],
    });
  };

  const removeItem = (index) => {
    if (formData.items.length === 1) return;
    setFormData({ ...formData, items: formData.items.filter((_, i) => i !== index) });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index][field] = value;
    setFormData({ ...formData, items: newItems });
  };

  // When user picks from Item Master select
  const handleMasterItemSelect = (index, itemId) => {
    const found = masterItems.find((m) => m._id === itemId);
    const newItems = [...formData.items];
    if (found) {
      newItems[index].description = found.name;
      newItems[index].price = found.price;
      newItems[index].itemId = found._id;
      newItems[index].taxPercent = found.taxPercentage || 0;
      newItems[index].discountPercent = 0;
    } else {
      newItems[index].itemId = '';
      newItems[index].taxPercent = 0;
      newItems[index].discountPercent = 0;
    }
    setFormData({ ...formData, items: newItems });
  };

  // ── Totals ───────────────────────────────────────────────────────────────
  const subtotal = formData.items.reduce(
    (acc, item) => acc + (Number(item.quantity || 0) * Number(item.price || 0)),
    0
  );
  const totalDiscount = formData.items.reduce(
    (acc, item) => acc + (Number(item.quantity || 0) * Number(item.price || 0) * (Number(item.discountPercent || 0) / 100)),
    0
  );
  const grandTotal = subtotal - totalDiscount;
  const itemsTax = formData.items.reduce(
    (acc, item) => {
      const amt = Number(item.quantity || 0) * Number(item.price || 0);
      const disc = amt * (Number(item.discountPercent || 0) / 100);
      return acc + ((amt - disc) * (Number(item.taxPercent || 0) / 100));
    },
    0
  );
  const total = grandTotal + itemsTax + Number(formData.tax || 0);

  const actualAmountPaid = 
    paymentType === 'unpaid' ? 0 :
    paymentType === 'full' ? total :
    Number(customAmountReceived || 0);

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.customer) return toast.error('Select a customer');

    if (paymentType === 'partial' && (actualAmountPaid < 0 || actualAmountPaid > total)) {
      return toast.error(`Received amount must be between 0 and total (₹${total.toFixed(2)})`);
    }

    setSubmitting(true);
    try {
      const payload = {
        customer: formData.customer,
        business: activeBusiness._id,
        items: formData.items.map(({ description, quantity, price, discountPercent, taxPercent }) => ({
          description,
          quantity: Number(quantity),
          price: Number(price),
          discountPercent: Number(discountPercent || 0),
          taxPercent: Number(taxPercent || 0),
        })),
        tax: Number(formData.tax || 0),
        status: actualAmountPaid >= total ? 'paid' : 'pending',
        amountPaid: actualAmountPaid,
        paymentMethod: actualAmountPaid > 0 ? paymentMethod : 'none',
      };
      const { data } = await createInvoice(payload);
      toast.success('Invoice created successfully!');
      navigate(`/invoice/${data._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create invoice');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center p-20">
        <Loader2 className="animate-spin h-10 w-10 text-primary-500" />
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/invoices')}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-3xl font-bold text-white tracking-tight">Generate Invoice</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Selection */}
        <div className="glass p-6 rounded-2xl border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-primary-400 font-bold uppercase tracking-widest text-xs">
            <User className="h-4 w-4" /> Client Details
          </div>
          <select
            value={formData.customer}
            onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
            disabled={submitting}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 px-4 text-white focus:border-primary-500 outline-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            required
          >
            <option value="">Select a Customer</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.phone})
              </option>
            ))}
          </select>

          {formData.customer && (
            (() => {
              const selected = customers.find(c => c._id === formData.customer);
              if (!selected) return null;
              return (
                <div className="mt-3 p-3.5 rounded-xl bg-slate-950/40 border border-slate-800/80 text-xs text-slate-400 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                  <p><span className="font-semibold text-slate-300">Phone:</span> {selected.phone}</p>
                  {selected.email && <p><span className="font-semibold text-slate-300">Email:</span> {selected.email}</p>}
                  {selected.address && <p><span className="font-semibold text-slate-300">Address:</span> {selected.address}</p>}
                  {selected.taxNumber && (
                    <p>
                      <span className="font-semibold text-slate-300">Tax / GST Number:</span>{' '}
                      <span className="text-primary-400 font-bold">{selected.taxNumber}</span>
                    </p>
                  )}
                </div>
              );
            })()
          )}
        </div>

        {/* Itemized List */}
        <div className="glass rounded-2xl border-slate-800 overflow-hidden">
          {/* Section Header */}
          <div className="p-5 border-b border-slate-800 bg-slate-900/60 flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-primary-600/10 border border-primary-500/20 text-primary-400">
                <Package className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-white text-sm">Itemized List</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {formData.items.length} item{formData.items.length !== 1 ? 's' : ''} · scroll right to see all columns
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addItem}
              disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-xs font-bold text-white transition-all cursor-pointer shadow-lg shadow-primary-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="h-3.5 w-3.5" /> Add Item
            </button>
          </div>

          {/* Scrollable Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1450px] border-collapse">
              {/* Table Header */}
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800">
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-center w-10">#</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-left min-w-[180px]">Item Master</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-left min-w-[200px]">Description</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-center w-28">Qty</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right w-36">Price (₹)</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right w-32">Total</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-amber-500/70 text-center w-24">Disc %</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-amber-500/70 text-right w-32">Disc Amt</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-blue-400/70 text-center w-24">Tax %</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-blue-400/70 text-right w-32">Tax Amt</th>
                  <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-primary-400 text-right w-36">Net Amount</th>
                  <th className="px-4 py-3 w-12"></th>
                </tr>
              </thead>

              {/* Table Body */}
              <tbody className="divide-y divide-slate-800/60">
                {formData.items.map((item, index) => {
                  const rowTotal      = Number(item.quantity || 0) * Number(item.price || 0);
                  const rowDisc       = rowTotal * (Number(item.discountPercent || 0) / 100);
                  const rowDiscounted = rowTotal - rowDisc;
                  const rowTax        = rowDiscounted * (Number(item.taxPercent || 0) / 100);
                  const rowNet        = rowDiscounted + rowTax;

                  return (
                    <tr key={index} className="hover:bg-slate-800/20 transition-colors group">

                      {/* # */}
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center h-8">
                          <div className="w-6 h-6 mx-auto rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[11px] text-slate-400 font-bold">
                            {index + 1}
                          </div>
                        </div>
                      </td>

                      {/* Item Master */}
                      <td className="px-4 py-3">
                        <div className="relative">
                          <select
                            value={item.itemId || ''}
                            onChange={(e) => handleMasterItemSelect(index, e.target.value)}
                            disabled={submitting}
                            className="w-full bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-primary-500 rounded-lg py-2 pl-2.5 pr-8 text-xs text-white outline-none transition-colors appearance-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <option value="">
                              {masterItems.length === 0 ? '— No items —' : '— Select —'}
                            </option>
                            {masterItems.map((m) => (
                              <option key={m._id} value={m._id}>
                                {m.name} · ₹{m.price?.toFixed(2)}{m.taxPercentage > 0 ? ` (${m.taxPercentage}%)` : ''}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
                        </div>
                      </td>

                      {/* Description */}
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="Item name / description..."
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                          disabled={submitting}
                          className="w-full bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-primary-500 rounded-lg py-2 px-2.5 text-xs text-white placeholder-slate-600 outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          required
                        />
                      </td>

                      {/* Qty */}
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity ?? ''}
                          placeholder="0"
                          onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                          disabled={submitting}
                          onWheel={(e) => e.target.blur()}
                          className="w-full text-center bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-primary-500 rounded-lg py-2 px-2 text-xs text-white outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          required
                        />
                      </td>

                      {/* Price */}
                      <td className="px-4 py-3">
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">₹</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.price ?? ''}
                            placeholder="0.00"
                            onChange={(e) => updateItem(index, 'price', e.target.value)}
                            disabled={submitting}
                            onWheel={(e) => e.target.blur()}
                            className="w-full text-right bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-primary-500 rounded-lg py-2 pl-6 pr-2.5 text-xs text-white outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            required
                          />
                        </div>
                      </td>

                      {/* Gross Total */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end h-8">
                          <span className="text-xs font-bold text-slate-300">₹{rowTotal.toFixed(2)}</span>
                        </div>
                      </td>

                      {/* Discount % */}
                      <td className="px-4 py-3">
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0"
                            value={item.discountPercent ?? ''}
                            onChange={(e) => updateItem(index, 'discountPercent', e.target.value)}
                            disabled={submitting}
                            onWheel={(e) => e.target.blur()}
                            className="w-full text-center bg-amber-500/5 border border-amber-500/20 hover:border-amber-500/40 focus:border-amber-500/70 rounded-lg py-2 pr-5 pl-2 text-xs text-white outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-amber-500/60 text-[10px] font-black">%</span>
                        </div>
                      </td>

                      {/* Disc Amt */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end h-8">
                          <span className="text-xs font-bold text-amber-400">-₹{rowDisc.toFixed(2)}</span>
                        </div>
                      </td>

                      {/* Tax % */}
                      <td className="px-4 py-3">
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0"
                            value={item.taxPercent ?? ''}
                            onChange={(e) => updateItem(index, 'taxPercent', e.target.value)}
                            disabled={submitting}
                            onWheel={(e) => e.target.blur()}
                            className="w-full text-center bg-blue-500/5 border border-blue-500/20 hover:border-blue-500/40 focus:border-blue-500/70 rounded-lg py-2 pr-5 pl-2 text-xs text-white outline-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-400/60 text-[10px] font-black">%</span>
                        </div>
                      </td>

                      {/* Tax Amt */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end h-8">
                          <span className="text-xs font-bold text-blue-400">+₹{rowTax.toFixed(2)}</span>
                        </div>
                      </td>

                      {/* Net Amount */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end h-8">
                          <span className="text-sm font-black text-primary-400">₹{rowNet.toFixed(2)}</span>
                        </div>
                      </td>

                      {/* Delete */}
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center h-8">
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            disabled={formData.items.length === 1 || submitting}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition-all disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary & Tax */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass p-6 rounded-2xl border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-primary-400 font-bold uppercase tracking-widest text-xs">
              <Percent className="h-4 w-4" /> Additional Charges
            </div>
            <div className="space-y-2">
              <label className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                Other Service Charge (₹)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-slate-500 text-sm font-medium">₹</span>
                <input
                  type="number"
                  value={formData.tax ?? ''}
                  onChange={(e) => setFormData({ ...formData, tax: e.target.value })}
                  disabled={submitting}
                  onWheel={(e) => e.target.blur()}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-7 pr-4 text-white focus:border-primary-500 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          <div className="glass p-6 rounded-2xl border-primary-500/30 bg-primary-600/5 space-y-4 shadow-lg shadow-primary-900/10">
            <div className="flex items-center justify-between text-slate-400 text-sm">
              <span>Subtotal</span>
              <span className="font-bold">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400 text-sm">
              <span>Total Discount</span>
              <span className="font-bold text-rose-450">-₹{totalDiscount.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400 text-sm">
              <span>Grand Total</span>
              <span className="font-bold">₹{grandTotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400 text-sm">
              <span>Tax / Charges</span>
              <span className="font-bold">₹{(itemsTax + Number(formData.tax || 0)).toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-800 pt-4 flex items-center justify-between">
              <span className="text-white font-black text-lg">Net Payable</span>
              <span className="text-2xl font-black text-primary-400">₹{total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Payment and Receipt Section */}
        <div className="glass p-6 rounded-2xl border-slate-800 space-y-4 shadow-md bg-slate-950/20">
          <div className="flex items-center gap-2 text-primary-400 font-bold uppercase tracking-widest text-xs">
            <CreditCard className="h-4 w-4" /> Invoice Payment &amp; Receipt
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Payment Type Selection */}
            <div className="space-y-2">
              <label className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                Payment Type
              </label>
              <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800 h-[46px]">
                <button
                  type="button"
                  onClick={() => setPaymentType('unpaid')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    paymentType === 'unpaid'
                      ? 'bg-rose-500/10 border border-rose-500/20 text-rose-450 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Credit (Unpaid)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentType('partial')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    paymentType === 'partial'
                      ? 'bg-amber-500/10 border border-amber-500/20 text-amber-450 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Partial
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentType('full')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    paymentType === 'full'
                      ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-450 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Fully Paid
                </button>
              </div>
            </div>

            {/* Custom Amount Received Input (if Partial selected) */}
            <div className="space-y-2">
              <label className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                Amount Received (₹)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-slate-500 text-sm font-medium">₹</span>
                <input
                  type="number"
                  min="0"
                  max={total}
                  step="0.01"
                  value={
                    paymentType === 'unpaid' ? '0' :
                    paymentType === 'full' ? total.toFixed(2) :
                    customAmountReceived
                  }
                  onChange={(e) => {
                    if (paymentType === 'partial') {
                      setCustomAmountReceived(e.target.value);
                    }
                  }}
                  disabled={paymentType !== 'partial' || submitting}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-7 pr-4 text-white focus:border-primary-500 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          {/* Payment Method Selector (visible if amount received > 0) */}
          {actualAmountPaid > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800/40 animate-in fade-in duration-200">
              <label className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                Payment Method
              </label>
              <div className="flex gap-4 max-w-xs">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`flex-1 py-3 rounded-xl border font-bold text-sm transition-all ${
                    paymentMethod === 'cash'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-md'
                      : 'border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-350'
                  }`}
                >
                  Cash Payment
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`flex-1 py-3 rounded-xl border font-bold text-sm transition-all ${
                    paymentMethod === 'upi'
                      ? 'bg-primary-600/20 border-primary-500 text-primary-400 shadow-md'
                      : 'border-slate-800 bg-slate-900/30 text-slate-400 hover:text-slate-350'
                  }`}
                >
                  UPI Payment
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl py-5 text-lg font-black text-white bg-primary-600 hover:bg-primary-500 shadow-xl shadow-primary-600/20 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="animate-spin h-6 w-6" />
          ) : (
            <>
              <Save className="h-6 w-6" />
              SAVE &amp; PREVIEW INVOICE
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default CreateInvoice;
