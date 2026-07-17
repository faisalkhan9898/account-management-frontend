import React, { useState, useEffect } from 'react';
import { X, Package, Loader2, Calendar, Tag, FileText, IndianRupee } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-hot-toast';
import { getItemById } from '../api/item';

const ViewItemModal = ({ isOpen, onClose, itemId }) => {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchItemDetails = async () => {
      if (!itemId || !isOpen) return;
      
      try {
        setLoading(true);
        const { data } = await getItemById(itemId);
        setItem(data);
      } catch (error) {
        toast.error('Failed to load item details');
        onClose();
      } finally {
        setLoading(false);
      }
    };

    fetchItemDetails();
  }, [itemId, isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass w-full max-w-md rounded-2xl border border-slate-700/50 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-500/20 rounded-xl">
              <Package className="h-5 w-5 text-primary-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Item Details</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-700/50 rounded-xl transition-colors text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar">
          {loading || !item ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3 text-slate-400">
              <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
              Loading item details...
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header Info */}
              <div className="text-center pb-6 border-b border-slate-800">
                <div className="h-16 w-16 mx-auto bg-slate-800 border border-slate-700 rounded-2xl flex items-center justify-center mb-4">
                  <Package className="h-8 w-8 text-primary-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-1">{item.name}</h3>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  item.type === 'Product' 
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}>
                  {item.type}
                </span>
              </div>

              {/* Details Grid */}
              <div className="grid gap-4">
                <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50 flex items-start gap-3">
                  <IndianRupee className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-slate-500">Price</div>
                    <div className="text-lg font-bold text-white">₹{item.price?.toFixed(2)}</div>
                  </div>
                </div>

                <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50 flex items-start gap-3">
                  <FileText className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-slate-500 mb-1">Description</div>
                    <div className="text-slate-300 text-sm leading-relaxed">
                      {item.description || 'No description provided.'}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800/50 flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-slate-500 mb-1">Added On</div>
                    <div className="text-slate-300 text-sm">
                      {item.createdAt ? format(new Date(item.createdAt), 'MMM dd, yyyy - h:mm a') : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-700/50 bg-slate-800/50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-xl transition-colors font-medium"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewItemModal;
