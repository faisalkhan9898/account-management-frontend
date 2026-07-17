import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Package, Plus, Search, Edit2, Trash2, MoreVertical, ExternalLink, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'react-hot-toast';
import { getItemsByBusiness, deleteItem } from '../api/item';
import AddItemModal from '../components/AddItemModal';
import EditItemModal from '../components/EditItemModal';
import ViewItemModal from '../components/ViewItemModal';

const ItemMaster = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDropdownId, setOpenDropdownId] = useState(null);
  
  const { activeBusiness } = useSelector((state) => state.business);

  const fetchItems = async () => {
    if (!activeBusiness) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const { data } = await getItemsByBusiness(activeBusiness._id);
      setItems(data);
    } catch (error) {
      const errMsg = error.response?.data?.message || error.message || 'Unknown error';
      const errStatus = error.response?.status || 'NO_STATUS';
      console.error('[ItemMaster] Error loading items:', errStatus, errMsg);
      toast.error(`Failed to load items: [${errStatus}] ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [activeBusiness]);

  useEffect(() => {
    const handleClickOutside = () => setOpenDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleItemAdded = (newItem) => {
    setItems([newItem, ...items]);
  };

  const handleItemUpdated = (updatedItem) => {
    setItems(items.map(item => item._id === updatedItem._id ? updatedItem : item));
  };

  const handleEditClick = (item) => {
    setSelectedItem(item);
    setIsEditModalOpen(true);
  };

  const handleViewClick = (item) => {
    setSelectedItem(item);
    setIsViewModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await deleteItem(id);
        setItems(items.filter(item => item._id !== id));
        toast.success('Item deleted successfully');
      } catch (error) {
        toast.error('Failed to delete item');
      }
    }
  };

  const handleExport = () => {
    const dataToExport = items.map(item => ({
      Name: item.name,
      Type: item.type === 'product' ? 'Product' : 'Service',
      'Price (INR)': item.price,
      'Tax Rate (%)': item.taxPercentage || 0,
      Description: item.description || '—',
      'Date Added': item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Items");
    XLSX.writeFile(wb, `${activeBusiness.name}_Items.xlsx`);
    toast.success('Excel exported successfully!');
  };

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <Package className="h-8 w-8 text-primary-500" />
            Item Master
          </h1>
          <p className="text-slate-400 mt-1">Manage your products and inventory</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white px-4 py-2 rounded-xl font-medium transition-colors shadow-lg shadow-primary-600/20"
        >
          <Plus className="h-5 w-5" />
          Add New Item
        </button>
      </div>

      <div className="glass rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-900/50">
          <div className="flex flex-col sm:flex-row gap-4 w-full items-center justify-between">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className="relative w-full sm:w-96">
                <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search items by name or type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                />
              </div>
              <button 
                onClick={handleExport}
                className="flex items-center gap-2 px-4 py-2 bg-slate-950 border border-slate-800 text-sm font-medium text-slate-300 hover:text-white rounded-xl transition-colors shrink-0"
              >
                <Download className="h-4 w-4" /> Export to Excel
              </button>
            </div>
            <div className="text-sm text-slate-400 shrink-0">
              Showing {filteredItems.length} items
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto min-h-[250px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/80 border-b border-slate-800">
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Name</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Type</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300">Description</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300 text-right">Price</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300 text-center">Tax</th>
                <th className="px-6 py-4 text-sm font-semibold text-slate-300 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      Loading items...
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-12 w-12 rounded-full bg-slate-800/50 flex items-center justify-center mb-3">
                        <Package className="h-6 w-6 text-slate-500" />
                      </div>
                      <p className="text-slate-300 font-medium">No items found</p>
                      <p className="text-slate-500 text-sm mt-1">
                        {searchTerm ? "Try adjusting your search" : "Add your first item to get started"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-medium text-white">{item.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        item.type === 'Product' 
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {item.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400 max-w-xs truncate">
                      {item.description || '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-medium text-white">
                        ₹{item.price?.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {item.taxPercentage > 0 ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          {item.taxPercentage}%
                        </span>
                      ) : (
                        <span className="text-slate-600 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownId(openDropdownId === item._id ? null : item._id);
                        }}
                        className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                      >
                        <MoreVertical className="h-5 w-5" />
                      </button>

                      {openDropdownId === item._id && (
                        <div 
                          className="absolute right-10 top-12 w-48 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden py-1 animate-in zoom-in-95 duration-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button 
                            onClick={() => {
                              setOpenDropdownId(null);
                              handleViewClick(item);
                            }}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:text-white hover:bg-slate-700/50 transition-colors w-full text-left"
                          >
                            <ExternalLink className="h-4 w-4" />
                            View Details
                          </button>
                          <button 
                            onClick={() => {
                              setOpenDropdownId(null);
                              handleEditClick(item);
                            }}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:text-white hover:bg-slate-700/50 transition-colors w-full text-left"
                          >
                            <Edit2 className="h-4 w-4" />
                            Edit Details
                          </button>
                          <button 
                            onClick={() => {
                              setOpenDropdownId(null);
                              handleDelete(item._id);
                            }}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors w-full text-left"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete Item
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

      <AddItemModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        businessId={activeBusiness?._id}
        onItemAdded={handleItemAdded}
      />

      <EditItemModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedItem(null);
        }}
        item={selectedItem}
        businessId={activeBusiness?._id}
        onItemUpdated={handleItemUpdated}
      />

      <ViewItemModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedItem(null);
        }}
        itemId={selectedItem?._id}
      />
    </div>
  );
};

export default ItemMaster;
