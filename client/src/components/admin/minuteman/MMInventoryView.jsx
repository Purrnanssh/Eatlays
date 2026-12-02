import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Boxes, 
  Plus, 
  RotateCw, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowUpDown,
  Search,
  Filter,
  X,
  History,
  Package,
  Layers,
  Edit2,
  Trash2
} from 'lucide-react';
import toast from 'react-hot-toast';

const MMInventoryView = () => {
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory', 'products', 'transactions', 'low-stock'
  const [inventories, setInventories] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Stock Adjustment Modal
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [targetItem, setTargetItem] = useState(null);
  const [newStockVal, setNewStockVal] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  // Add Stock (Purchase) Modal
  const [addStockModalOpen, setAddStockModalOpen] = useState(false);
  const [stockInProduct, setStockInProduct] = useState('');
  const [stockInLocation, setStockInLocation] = useState('');
  const [stockInQty, setStockInQty] = useState('');
  const [stockInReason, setStockInReason] = useState('Supplier Stock-In');

  // Add/Edit Product Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [pSku, setPSku] = useState('');
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pSellingPrice, setPSellingPrice] = useState('');
  const [pPurchaseCost, setPPurchaseCost] = useState('');
  const [pUnit, setPUnit] = useState('pack');
  const [pPackageSize, setPPackageSize] = useState('');
  const [pBarcode, setPBarcode] = useState('');
  const [pImage, setPImage] = useState('');
  const [pThreshold, setPThreshold] = useState('5');
  const [pFeatured, setPFeatured] = useState(false);

  const fetchLocationsAndCategories = async () => {
    try {
      const [{ data: locData }, { data: catData }] = await Promise.all([
        axios.get('/api/minuteman/locations'),
        axios.get('/api/minuteman/categories?includeInactive=true'),
      ]);
      setLocations(locData || []);
      setCategories(catData || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedLocation) params.locationId = selectedLocation;
      if (selectedCategory) params.categoryId = selectedCategory;

      const { data } = await axios.get('/api/minuteman/admin/inventory', { params });
      setInventories(data || []);
    } catch (err) {
      toast.error('Failed to load inventory records');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/admin/products?includeInactive=true');
      setProducts(data.products || []);
    } catch (err) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedLocation) params.locationId = selectedLocation;
      const { data } = await axios.get('/api/minuteman/admin/inventory/transactions', { params });
      setTransactions(data.transactions || []);
    } catch (err) {
      toast.error('Failed to load transaction audit history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocationsAndCategories();
  }, []);

  useEffect(() => {
    if (activeTab === 'inventory' || activeTab === 'low-stock') {
      fetchInventory();
    } else if (activeTab === 'products') {
      fetchProducts();
    } else if (activeTab === 'transactions') {
      fetchTransactions();
    }
  }, [activeTab, selectedLocation, selectedCategory]);

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!targetItem) return;

    if (!adjustReason || !adjustReason.trim()) {
      return toast.error('A mandatory reason is required for stock adjustments');
    }

    setAdjusting(true);
    try {
      await axios.post('/api/minuteman/admin/inventory/adjust', {
        locationId: targetItem.location._id,
        productId: targetItem.product._id,
        newCurrentStock: Number(newStockVal),
        reason: adjustReason.trim(),
      });

      toast.success('Inventory stock level updated successfully');
      setAdjustModalOpen(false);
      setTargetItem(null);
      setNewStockVal('');
      setAdjustReason('');
      fetchInventory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update stock');
    } finally {
      setAdjusting(false);
    }
  };

  const handleAddStockSubmit = async (e) => {
    e.preventDefault();
    if (!stockInProduct || !stockInLocation || !stockInQty) {
      return toast.error('Please fill in all required fields');
    }

    try {
      await axios.post('/api/minuteman/admin/inventory/add-stock', {
        locationId: stockInLocation,
        productId: stockInProduct,
        quantity: Number(stockInQty),
        reason: stockInReason || 'Supplier Stock-In',
      });

      toast.success(`Added ${stockInQty} units to inventory`);
      setAddStockModalOpen(false);
      setStockInProduct('');
      setStockInQty('');
      fetchInventory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add stock');
    }
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        productId: pSku,
        name: pName,
        categoryId: pCategory,
        brand: pBrand,
        sellingPrice: Math.round(Number(pSellingPrice) * 100),
        purchaseCost: Math.round(Number(pPurchaseCost || 0) * 100),
        unit: pUnit,
        packageSize: pPackageSize,
        barcode: pBarcode,
        image: pImage,
        lowStockThreshold: Number(pThreshold || 5),
        isFeatured: pFeatured,
      };

      if (editingProductId) {
        await axios.put(`/api/minuteman/admin/products/${editingProductId}`, payload);
        toast.success('Product updated successfully');
      } else {
        await axios.post('/api/minuteman/admin/products', payload);
        toast.success('Product created and initialized across hubs');
      }

      setProductModalOpen(false);
      resetProductForm();
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleToggleProductActive = async (p) => {
    try {
      await axios.put(`/api/minuteman/admin/products/${p._id}`, {
        isActive: !p.isActive,
      });
      toast.success(`Product ${p.isActive ? 'deactivated' : 'activated'}`);
      fetchProducts();
    } catch (err) {
      toast.error('Failed to update product status');
    }
  };

  const openEditProduct = (p) => {
    setEditingProductId(p._id);
    setPSku(p.productId);
    setPName(p.name);
    setPCategory(p.categoryId?._id || p.categoryId);
    setPBrand(p.brand || '');
    setPSellingPrice(p.sellingPrice ? (p.sellingPrice / 100).toFixed(2) : '');
    setPPurchaseCost(p.purchaseCost ? (p.purchaseCost / 100).toFixed(2) : '0.00');
    setPUnit(p.unit || 'pack');
    setPPackageSize(p.packageSize || '');
    setPBarcode(p.barcode || '');
    setPImage(p.image || '');
    setPThreshold(p.lowStockThreshold || 5);
    setPFeatured(p.isFeatured || false);
    setProductModalOpen(true);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setPSku('');
    setPName('');
    setPCategory(categories[0]?._id || '');
    setPBrand('');
    setPSellingPrice('');
    setPPurchaseCost('');
    setPUnit('pack');
    setPPackageSize('');
    setPBarcode('');
    setPImage('');
    setPThreshold('5');
    setPFeatured(false);
  };

  const filteredInventories = inventories.filter((inv) => {
    if (activeTab === 'low-stock' && !inv.isLowStock) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return inv.product?.name?.toLowerCase().includes(q) ||
           inv.product?.productId?.toLowerCase().includes(q) ||
           inv.product?.brand?.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Boxes className="w-6 h-6 text-[#8FFF00]" /> Location-Based Inventory & Catalogue
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Track central packaged goods, location stocks, atomic reservations, stock-in, and audit movements
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'products' ? (
            <button
              onClick={() => {
                resetProductForm();
                setProductModalOpen(true);
              }}
              className="btn-lime px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Product SKU
            </button>
          ) : (
            <button
              onClick={() => {
                setStockInLocation(locations[0]?._id || '');
                setStockInProduct(products[0]?._id || '');
                setAddStockModalOpen(true);
              }}
              className="btn-lime px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Stock-In (Purchase)
            </button>
          )}

          <button
            onClick={() => {
              if (activeTab === 'products') fetchProducts();
              else if (activeTab === 'transactions') fetchTransactions();
              else fetchInventory();
            }}
            className="btn-secondary px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCw className={`w-3.5 h-3.5 text-[#8FFF00] ${loading ? 'animate-spin' : ''}`} /> Sync
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#263323] pb-3 text-xs font-bold">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-2 rounded-xl transition ${
            activeTab === 'inventory'
              ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40 shadow-sm'
              : 'text-[#B1B9AF] hover:text-[#F5F7F2]'
          }`}
        >
          Location Inventory ({inventories.length})
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`px-4 py-2 rounded-xl transition ${
            activeTab === 'products'
              ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40 shadow-sm'
              : 'text-[#B1B9AF] hover:text-[#F5F7F2]'
          }`}
        >
          Product Catalogue ({products.length})
        </button>

        <button
          onClick={() => setActiveTab('low-stock')}
          className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
            activeTab === 'low-stock'
              ? 'bg-amber-950/40 text-amber-400 border border-amber-600/40'
              : 'text-[#B1B9AF] hover:text-amber-400'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Low-Stock Alerts ({inventories.filter((i) => i.isLowStock).length})
        </button>

        <button
          onClick={() => setActiveTab('transactions')}
          className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
            activeTab === 'transactions'
              ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40 shadow-sm'
              : 'text-[#B1B9AF] hover:text-[#F5F7F2]'
          }`}
        >
          <History className="w-3.5 h-3.5" /> Transaction Audit Log
        </button>
      </div>

      {/* Filter Bar */}
      {activeTab !== 'transactions' && (
        <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#101710] p-4 rounded-2xl border border-[#263323]">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#929B90] absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by product name, SKU, or brand..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl pl-10 pr-4 py-2 text-xs text-[#F5F7F2] outline-none"
            />
          </div>

          {(activeTab === 'inventory' || activeTab === 'low-stock') && (
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full sm:w-auto bg-[#151F15] border border-[#263323] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none"
            >
              <option value="">All Fulfilment Depots</option>
              {locations.map((loc) => (
                <option key={loc._id} value={loc._id}>
                  {loc.name} ({loc.locationId})
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-auto bg-[#151F15] border border-[#263323] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* TAB 1 & TAB 3: INVENTORY & LOW STOCK TABLES */}
      {(activeTab === 'inventory' || activeTab === 'low-stock') && (
        <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Product Item</th>
                  <th className="py-3.5 px-6">Fulfilment Depot</th>
                  <th className="py-3.5 px-6 text-center">Current Stock</th>
                  <th className="py-3.5 px-6 text-center">Reserved</th>
                  <th className="py-3.5 px-6 text-center">Available Stock</th>
                  <th className="py-3.5 px-6 text-center">Threshold</th>
                  <th className="py-3.5 px-6 text-center">Status</th>
                  <th className="py-3.5 px-6 text-right">Adjust Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263323]">
                {filteredInventories.map((inv) => (
                  <tr key={inv._id} className="hover:bg-[#151F15]/40 transition">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {inv.product?.image ? (
                          <img
                            src={inv.product.image}
                            alt=""
                            className="w-8 h-8 rounded-lg object-cover bg-black/40 border border-[#263323]"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-[#151F15] border border-[#263323] flex items-center justify-center text-[#8FFF00]">
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-[#F5F7F2]">{inv.product?.name || 'Unnamed Product'}</p>
                          <span className="font-mono text-[10px] text-[#929B90]">
                            {inv.product?.productId} • {inv.product?.packageSize || inv.product?.unit}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <p className="font-medium text-[#F5F7F2]">{inv.location?.name || 'Central Hub'}</p>
                      <span className="font-mono text-[10px] text-[#8FFF00]">{inv.location?.locationId}</span>
                    </td>

                    <td className="py-4 px-6 text-center font-mono font-bold text-sm text-[#F5F7F2]">
                      {inv.currentStock}
                    </td>

                    <td className="py-4 px-6 text-center font-mono text-sm text-amber-400">
                      {inv.reservedStock}
                    </td>

                    <td className="py-4 px-6 text-center font-mono font-black text-sm text-[#8FFF00]">
                      {inv.availableStock}
                    </td>

                    <td className="py-4 px-6 text-center font-mono text-xs text-[#929B90]">
                      {inv.lowStockThreshold}
                    </td>

                    <td className="py-4 px-6 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          inv.availableStock === 0
                            ? 'bg-red-950/40 text-red-400 border border-red-800/40'
                            : inv.isLowStock
                            ? 'bg-amber-950/40 text-amber-400 border border-amber-800/40'
                            : 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/40'
                        }`}
                      >
                        {inv.availableStock === 0 ? 'OUT OF STOCK' : inv.isLowStock ? 'LOW STOCK' : 'IN STOCK'}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => {
                          setTargetItem(inv);
                          setNewStockVal(inv.currentStock.toString());
                          setAdjustReason('');
                          setAdjustModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#151F15] border border-[#263323] hover:border-[#8FFF00] text-xs font-semibold text-[#8FFF00] transition"
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCT CATALOGUE */}
      {activeTab === 'products' && (
        <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">SKU / Item</th>
                  <th className="py-3.5 px-6">Category & Brand</th>
                  <th className="py-3.5 px-6 text-right">Selling Price</th>
                  <th className="py-3.5 px-6 text-right">Cost Price (Admin)</th>
                  <th className="py-3.5 px-6 text-center">Total Campus Stock</th>
                  <th className="py-3.5 px-6 text-center">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263323]">
                {products.map((p) => (
                  <tr key={p._id} className="hover:bg-[#151F15]/40 transition">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {p.image ? (
                          <img src={p.image} alt="" className="w-9 h-9 rounded-lg object-cover bg-black/40 border border-[#263323]" />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-[#151F15] border border-[#263323] flex items-center justify-center text-[#8FFF00]">
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-[#F5F7F2]">{p.name}</p>
                          <span className="font-mono text-[10px] text-[#8FFF00]">{p.productId}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <p className="font-medium text-[#F5F7F2]">{p.categoryId?.name || 'Uncategorized'}</p>
                      <span className="text-[10px] text-[#929B90]">{p.brand || 'EatLays Essentials'}</span>
                    </td>

                    <td className="py-4 px-6 text-right font-mono font-bold text-sm text-[#F5F7F2]">
                      ₹{typeof p.sellingPrice === 'number' ? (p.sellingPrice / 100).toFixed(2) : '0.00'}
                    </td>

                    <td className="py-4 px-6 text-right font-mono text-xs text-[#929B90]">
                      ₹{typeof p.purchaseCost === 'number' ? (p.purchaseCost / 100).toFixed(2) : '0.00'}
                    </td>

                    <td className="py-4 px-6 text-center font-mono font-bold text-sm text-[#8FFF00]">
                      {p.stockSummary?.totalAvailableStock || 0} units
                    </td>

                    <td className="py-4 px-6 text-center">
                      <button
                        onClick={() => handleToggleProductActive(p)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          p.isActive
                            ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40'
                            : 'bg-red-950/40 text-red-400 border-red-800/40'
                        }`}
                      >
                        {p.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </button>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => openEditProduct(p)}
                        className="p-1.5 rounded-lg bg-[#151F15] border border-[#263323] hover:border-[#8FFF00] text-[#B1B9AF] hover:text-[#8FFF00]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: TRANSACTION AUDIT LOG */}
      {activeTab === 'transactions' && (
        <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase font-bold text-[#929B90] tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Timestamp</th>
                  <th className="py-3.5 px-6">Product / Depot</th>
                  <th className="py-3.5 px-6 text-center">Type</th>
                  <th className="py-3.5 px-6 text-center">Quantity</th>
                  <th className="py-3.5 px-6 text-center">Prev → New Balance</th>
                  <th className="py-3.5 px-6">Reason / Operator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263323]">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-[#151F15]/40 transition font-mono">
                    <td className="py-4 px-6 text-[10px] text-[#929B90]">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>

                    <td className="py-4 px-6 font-sans">
                      <p className="font-bold text-[#F5F7F2]">{tx.productId?.name || 'Item'}</p>
                      <span className="text-[10px] text-[#8FFF00]">{tx.locationId?.name}</span>
                    </td>

                    <td className="py-4 px-6 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                          tx.type === 'PURCHASE'
                            ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40'
                            : tx.type === 'RESERVATION'
                            ? 'bg-amber-950/40 text-amber-400 border-amber-800/40'
                            : tx.type === 'FULFILLMENT_DEDUCTION'
                            ? 'bg-purple-950/40 text-purple-400 border-purple-800/40'
                            : 'bg-blue-950/40 text-blue-400 border-blue-800/40'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-center font-bold text-sm text-[#F5F7F2]">
                      {tx.quantity}
                    </td>

                    <td className="py-4 px-6 text-center text-xs">
                      <span className="text-[#929B90]">{tx.balanceBefore}</span>
                      <span className="text-[#8FFF00] mx-1">→</span>
                      <span className="font-bold text-[#F5F7F2]">{tx.balanceAfter}</span>
                    </td>

                    <td className="py-4 px-6 font-sans">
                      <p className="text-[#F5F7F2] text-xs font-medium">{tx.reason}</p>
                      <span className="text-[10px] text-[#929B90]">
                        By: {tx.performedBy?.name || 'System / Automated'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADJUST STOCK MODAL */}
      {adjustModalOpen && targetItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <div>
                <h3 className="font-display font-black text-lg text-[#F5F7F2]">Adjust Current Stock</h3>
                <p className="text-xs text-[#8FFF00] font-mono mt-0.5">
                  {targetItem.product?.name} ({targetItem.location?.name})
                </p>
              </div>
              <button onClick={() => setAdjustModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  New Physical Current Stock Count
                </label>
                <input
                  type="number"
                  min={targetItem.reservedStock || 0}
                  value={newStockVal}
                  onChange={(e) => setNewStockVal(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none font-mono text-base"
                />
                <span className="text-[10px] text-[#929B90] mt-1 block">
                  Must be ≥ currently reserved stock ({targetItem.reservedStock} units)
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-2 tracking-wider">
                  Mandatory Audit Reason
                </label>
                <input
                  type="text"
                  placeholder="e.g. Physical stock count audit, breakage loss"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2.5 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black"
                >
                  {adjusting ? 'Updating...' : 'Confirm Stock Correction →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STOCK-IN (PURCHASE) MODAL */}
      {addStockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">Record Supplier Stock-In</h3>
              <button onClick={() => setAddStockModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStockSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1.5 tracking-wider">
                  Target Fulfilment Hub
                </label>
                <select
                  value={stockInLocation}
                  onChange={(e) => setStockInLocation(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none"
                >
                  {locations.map((loc) => (
                    <option key={loc._id} value={loc._id}>
                      {loc.name} ({loc.locationId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1.5 tracking-wider">
                  Select Product Item
                </label>
                <select
                  value={stockInProduct}
                  onChange={(e) => setStockInProduct(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.productId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1.5 tracking-wider">
                  Quantity Received (Units)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 50"
                  value={stockInQty}
                  onChange={(e) => setStockInQty(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1.5 tracking-wider">
                  Supplier / Invoice Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Monthly restock from vendor"
                  value={stockInReason}
                  onChange={(e) => setStockInReason(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-4 py-2 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddStockModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
                >
                  Cancel
                </button>
                <button type="submit" className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black">
                  Add Stock Units →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT PRODUCT MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-black text-lg text-[#F5F7F2]">
                {editingProductId ? 'Edit Product Item' : 'Add Packaged Product SKU'}
              </h3>
              <button onClick={() => setProductModalOpen(false)} className="text-[#929B90] hover:text-[#F5F7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                    SKU Code / ID
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MM-PRD-015"
                    value={pSku}
                    onChange={(e) => setPSku(e.target.value.toUpperCase())}
                    required
                    disabled={!!editingProductId}
                    className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                    Category
                  </label>
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    required
                    className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                  Product Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lay's India's Magic Masala 50g"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  required
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                    Brand
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Lay's, Maggi, Coca-Cola"
                    value={pBrand}
                    onChange={(e) => setPBrand(e.target.value)}
                    className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                    Package Size
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 50g, 250ml"
                    value={pPackageSize}
                    onChange={(e) => setPPackageSize(e.target.value)}
                    className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    placeholder="20"
                    value={pSellingPrice}
                    onChange={(e) => setPSellingPrice(e.target.value)}
                    required
                    className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                    Cost Price (₹, Internal)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="15"
                    value={pPurchaseCost}
                    onChange={(e) => setPPurchaseCost(e.target.value)}
                    className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                  Product Image URL
                </label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={pImage}
                  onChange={(e) => setPImage(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none font-mono text-[11px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#929B90] mb-1 tracking-wider">
                    Low Stock Threshold
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pThreshold}
                    onChange={(e) => setPThreshold(e.target.value)}
                    className="w-full bg-[#151F15] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none font-mono"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="featuredCheck"
                    checked={pFeatured}
                    onChange={(e) => setPFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#8FFF00] rounded"
                  />
                  <label htmlFor="featuredCheck" className="text-xs text-[#F5F7F2] font-semibold cursor-pointer">
                    Featured Item
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="w-1/3 bg-[#151F15] text-[#B1B9AF] py-2.5 rounded-xl text-xs font-bold border border-[#263323]"
                >
                  Cancel
                </button>
                <button type="submit" className="w-2/3 btn-lime py-2.5 rounded-xl text-xs font-black">
                  {editingProductId ? 'Update Product →' : 'Create Product →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MMInventoryView;
