import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  RefreshCw,
  ChefHat,
  PackageCheck,
  AlertCircle,
  Store,
  Sparkles,
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Boxes,
  BookOpen,
  Truck,
  BarChart3,
  FileText,
  Users,
  Settings,
  Flame,
  Plus,
  Edit3,
  Trash2,
  X,
  Power,
  Ban,
} from 'lucide-react';

const MOCK_INVENTORY_ITEMS = [
  { id: 'inv_1', name: 'Sandwich Bread Loaves', category: 'Bakery', stock: 45, unit: 'packs', status: 'IN_STOCK', minRequired: 20 },
  { id: 'inv_2', name: 'Fresh Paneer (Cottage Cheese)', category: 'Dairy', stock: 14, unit: 'kg', status: 'LOW_STOCK', minRequired: 15 },
  { id: 'inv_3', name: 'Special Maggi Noodles', category: 'Dry Goods', stock: 120, unit: 'packets', status: 'IN_STOCK', minRequired: 30 },
  { id: 'inv_4', name: 'Coffee Beans (Espresso Roast)', category: 'Beverages', stock: 8.5, unit: 'kg', status: 'IN_STOCK', minRequired: 5 },
  { id: 'inv_5', name: 'Amul Salted Butter Blocks', category: 'Dairy', stock: 2, unit: 'kg', status: 'OUT_OF_STOCK', minRequired: 8 },
  { id: 'inv_6', name: 'Chipotle Sauce Dressing', category: 'Condiments', stock: 6, unit: 'bottles', status: 'LOW_STOCK', minRequired: 8 },
  { id: 'inv_7', name: 'Dosa Batter (Fermented)', category: 'Fresh Prep', stock: 32, unit: 'liters', status: 'IN_STOCK', minRequired: 10 },
  { id: 'inv_8', name: 'Mozzarella Shredded Cheese', category: 'Dairy', stock: 18, unit: 'kg', status: 'IN_STOCK', minRequired: 10 },
];

const INITIAL_DISH_FORM = {
  name: '',
  category: 'Snacks & Quick Bites',
  price: '',
  description: '',
  image: '',
  isAvailable: true,
};

const VendorDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [myShops, setMyShops] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [apiError, setApiError] = useState('');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [showAllOwnedOutlets, setShowAllOwnedOutlets] = useState(false);
  const [inventoryList, setInventoryList] = useState(MOCK_INVENTORY_ITEMS);

  // Menu CRUD modal state
  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [editingDishId, setEditingDishId] = useState(null);
  const [dishForm, setDishForm] = useState(INITIAL_DISH_FORM);
  const [savingDish, setSavingDish] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState('');
  const [togglingShop, setTogglingShop] = useState(false);

  // Settings edit state
  const [prepTimeDraft, setPrepTimeDraft] = useState('10');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [savingShopSettings, setSavingShopSettings] = useState(false);

  const authHeaders = () => {
    const token = localStorage.getItem('eatlays_token');
    return { Authorization: `Bearer ${token}` };
  };

  const selectedShop = useMemo(
    () => myShops.find((s) => s._id === selectedShopId) || myShops[0] || null,
    [myShops, selectedShopId]
  );

  useEffect(() => {
    if (selectedShop) {
      setPrepTimeDraft(String(selectedShop.estimatedPreparationTime ?? 10));
      setDescriptionDraft(selectedShop.description || '');
    }
  }, [selectedShop]);

  const fetchMenuForShop = useCallback(async (shopId) => {
    if (!shopId) {
      setMenuItems([]);
      return;
    }
    try {
      const { data } = await axios.get(`/api/shops/${shopId}/menu`);
      const persisted = Array.isArray(data)
        ? data.filter((item) => !item.isShowcaseOnly)
        : [];
      setMenuItems(persisted);
    } catch (error) {
      console.error('Failed to load shop menu:', error?.message);
      setMenuItems([]);
    }
  }, []);

  const fetchDashboardData = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) setIsRefreshing(true);
      try {
        const headers = authHeaders();
        const [shopsRes, ordersRes] = await Promise.all([
          axios.get('/api/shops/vendor/my-shops', { headers }),
          axios.get('/api/orders/vendor', { headers }),
        ]);

        const shopsData = Array.isArray(shopsRes.data) ? shopsRes.data : [];
        setMyShops(shopsData);

        const activeShopId =
          selectedShopId && shopsData.some((s) => s._id === selectedShopId)
            ? selectedShopId
            : shopsData[0]?._id || '';

        if (activeShopId && activeShopId !== selectedShopId) {
          setSelectedShopId(activeShopId);
        }

        setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
        setApiError('');

        if (activeShopId) {
          await fetchMenuForShop(activeShopId);
        } else {
          setMenuItems([]);
        }
      } catch (error) {
        const msg =
          error?.response?.data?.message ||
          'Unable to synchronize vendor data from the backend API.';
        setApiError(msg);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedShopId, fetchMenuForShop]
  );

  useEffect(() => {
    fetchDashboardData(false);
    const interval = setInterval(() => {
      fetchDashboardData(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  useEffect(() => {
    if (selectedShopId) {
      fetchMenuForShop(selectedShopId);
    }
  }, [selectedShopId, fetchMenuForShop]);

  const updateStatus = async (orderId, status) => {
    setUpdatingOrderId(orderId);
    try {
      await axios.put(
        `/api/orders/${orderId}/status`,
        { status },
        { headers: authHeaders() }
      );
      toast.success(`Order transitioned to ${status}`);
      await fetchDashboardData(false);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || `Failed to update order status to ${status}`
      );
      await fetchDashboardData(false);
    } finally {
      setUpdatingOrderId('');
    }
  };

  const toggleShopOpenState = async () => {
    if (!selectedShop?._id) return;
    setTogglingShop(true);
    try {
      const nextIsOpen = selectedShop.isOpen === false;
      await axios.put(
        `/api/shops/${selectedShop._id}`,
        { isOpen: nextIsOpen },
        { headers: authHeaders() }
      );
      toast.success(`${selectedShop.name} is now ${nextIsOpen ? 'OPEN' : 'CLOSED'} for orders`);
      await fetchDashboardData(false);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to update outlet status');
    } finally {
      setTogglingShop(false);
    }
  };

  const saveShopSettings = async (e) => {
    e.preventDefault();
    if (!selectedShop?._id) return;
    setSavingShopSettings(true);
    try {
      await axios.put(
        `/api/shops/${selectedShop._id}`,
        {
          estimatedPreparationTime: Number(prepTimeDraft) || 10,
          description: descriptionDraft,
        },
        { headers: authHeaders() }
      );
      toast.success('Outlet settings saved');
      await fetchDashboardData(false);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to save outlet settings');
    } finally {
      setSavingShopSettings(false);
    }
  };

  const toggleMenuItemStock = async (dish) => {
    const nextAvailable = dish.isAvailable === false;
    try {
      await axios.put(
        `/api/menu/${dish._id}`,
        { isAvailable: nextAvailable },
        { headers: authHeaders() }
      );
      toast.success(`${dish.name} marked ${nextAvailable ? 'Available' : 'Sold Out'}`);
      await fetchMenuForShop(selectedShopId);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to update menu availability');
    }
  };

  const openAddDishModal = () => {
    setEditingDishId(null);
    setDishForm(INITIAL_DISH_FORM);
    setDishModalOpen(true);
  };

  const openEditDishModal = (dish) => {
    setEditingDishId(dish._id);
    setDishForm({
      name: dish.name || '',
      category: dish.category || 'Snacks & Quick Bites',
      price: String(dish.price ?? ''),
      description: dish.description || '',
      image: dish.image || '',
      isAvailable: dish.isAvailable !== false,
    });
    setDishModalOpen(true);
  };

  const handleSaveDish = async (e) => {
    e.preventDefault();
    if (!selectedShopId) {
      toast.error('Select an owned outlet first.');
      return;
    }
    const numericPrice = Number(dishForm.price);
    if (!dishForm.name.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error('Provide a valid dish name and non-negative price.');
      return;
    }

    setSavingDish(true);
    try {
      const payload = {
        shopId: selectedShopId,
        name: dishForm.name.trim(),
        category: dishForm.category.trim() || 'Snacks & Quick Bites',
        price: numericPrice,
        description: dishForm.description.trim(),
        image: dishForm.image.trim(),
        isAvailable: dishForm.isAvailable,
      };
      if (editingDishId) {
        await axios.put(`/api/menu/${editingDishId}`, payload, { headers: authHeaders() });
        toast.success('Menu item updated');
      } else {
        await axios.post('/api/menu', payload, { headers: authHeaders() });
        toast.success('Menu item created');
      }
      setDishModalOpen(false);
      await fetchMenuForShop(selectedShopId);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to save menu item');
    } finally {
      setSavingDish(false);
    }
  };

  const handleDeleteDish = async (dish) => {
    try {
      await axios.delete(`/api/menu/${dish._id}`, { headers: authHeaders() });
      toast.success(`Removed "${dish.name}" from menu`);
      await fetchMenuForShop(selectedShopId);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to delete menu item');
    }
  };

  const restockInventoryItem = (itemId) => {
    setInventoryList((prev) =>
      prev.map((i) =>
        i.id === itemId ? { ...i, stock: i.stock + 20, status: 'IN_STOCK' } : i
      )
    );
    toast.success('Inventory restocked +20 units');
  };

  const scopedOrders = useMemo(() => {
    if (showAllOwnedOutlets || !selectedShopId) return orders;
    return orders.filter((o) => {
      const sid = typeof o.shopId === 'object' ? o.shopId?._id : o.shopId;
      return sid === selectedShopId;
    });
  }, [orders, showAllOwnedOutlets, selectedShopId]);

  const pendingOrders = scopedOrders.filter((o) => o.status === 'PENDING');
  const acceptedOrders = scopedOrders.filter((o) => o.status === 'ACCEPTED');
  const preparingOrders = scopedOrders.filter((o) => o.status === 'PREPARING');
  const readyOrders = scopedOrders.filter((o) => o.status === 'READY');
  const completedOrders = scopedOrders.filter((o) => o.status === 'COMPLETED');

  const nonCancelledOrders = scopedOrders.filter(
    (o) => !['CANCELLED', 'REJECTED'].includes(o.status)
  );
  const todayRevenue = nonCancelledOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const totalOrdersCount = scopedOrders.length;
  const avgOrderValue =
    nonCancelledOrders.length > 0
      ? Math.round(todayRevenue / nonCancelledOrders.length)
      : 0;

  const itemCountByName = useMemo(() => {
    const counts = new Map();
    const rev = new Map();
    for (const order of nonCancelledOrders) {
      for (const item of order.items || []) {
        const key = item.name || 'Item';
        counts.set(key, (counts.get(key) || 0) + (Number(item.quantity) || 1));
        rev.set(
          key,
          (rev.get(key) || 0) + (Number(item.price) || 0) * (Number(item.quantity) || 1)
        );
      }
    }
    return { counts, rev };
  }, [nonCancelledOrders]);

  const topItems = useMemo(() => {
    const entries = Array.from(itemCountByName.counts.entries())
      .map(([name, sold]) => ({
        name,
        sold,
        revenue: itemCountByName.rev.get(name) || 0,
      }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 4);

    const maxSold = entries[0]?.sold || 1;
    return entries.map((entry) => ({
      ...entry,
      percent: `${Math.max(12, Math.round((entry.sold / maxSold) * 100))}%`,
    }));
  }, [itemCountByName]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh] bg-[#050705]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <span className="bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">New Order</span>;
      case 'ACCEPTED':
        return <span className="bg-[#151F15] text-[#67A6C8] border border-[#67A6C8]/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">Accepted</span>;
      case 'PREPARING':
        return <span className="bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">Cooking</span>;
      case 'READY':
        return <span className="bg-[#8FFF00] text-[#050705] px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase shadow-[0_0_10px_rgba(143, 255, 0,0.4)]">Ready for Pickup</span>;
      case 'COMPLETED':
        return <span className="bg-[#151F15] text-[#B1B9AF] border border-[#1B261B] px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">Collected</span>;
      case 'REJECTED':
      case 'CANCELLED':
        return <span className="bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">{status}</span>;
      default:
        return <span className="bg-[#101710] text-[#B1B9AF] px-2.5 py-0.5 rounded-full text-[10px] font-bold">{status}</span>;
    }
  };

  const renderOrderCard = (order) => {
    const pin = order.pickupToken || (order.orderNumber ? order.orderNumber.slice(-4) : '0000');
    const isDigital = ['DEMO_UPI', 'DEMO_CARD'].includes(order.paymentMethod);
    const isPaid = order.paymentStatus === 'PAID';
    const blocksCompletion = isDigital && !isPaid;
    const isBusy = updatingOrderId === order._id;

    return (
      <div
        key={order._id}
        className="bg-[#101710] border border-[#263323] rounded-2xl p-5 shadow-xl flex flex-col justify-between hover:border-[#8FFF00]/40 transition-all group"
      >
        <div className="space-y-3">
          <div className="flex justify-between items-start gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-[#929B90]">#{order.orderNumber}</span>
                <span className="badge-token py-0.5 text-xs">PIN {pin}</span>
              </div>
              <h3 className="font-display font-bold text-base text-[#F5F7F2] mt-1">
                {order.studentId?.name || 'Campus Student'}
              </h3>
              <p className="text-[11px] text-[#929B90] font-medium flex items-center gap-1">
                <Store className="w-3 h-3 text-[#8FFF00]" /> {order.shopId?.name || selectedShop?.name || 'Outlet'}
              </p>
            </div>
            {getStatusBadge(order.status)}
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-[#0B100B] border border-[#1B261B]">
            <span className="text-[#929B90] uppercase">{order.paymentMethod || 'CASH_ON_PICKUP'}</span>
            <span className={isPaid ? 'text-[#8FFF00]' : 'text-[#FFB547]'}>
              {order.paymentStatus || 'PENDING'}
            </span>
          </div>

          <div className="bg-[#151F15] border border-[#263323] p-3 rounded-xl space-y-1.5 text-xs">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between font-medium">
                <span className="text-[#F5F7F2]">{item.quantity}x {item.name}</span>
                <span className="font-mono text-[#8FFF00]">₹{item.price * item.quantity}.00</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#263323] flex items-center justify-between gap-2 flex-wrap">
          <div className="font-display font-black text-base text-[#8FFF00]">
            ₹{order.total}.00
          </div>

          <div className="flex gap-2 flex-wrap justify-end">
            {order.status === 'PENDING' && (
              <>
                <button
                  onClick={() => updateStatus(order._id, 'REJECTED')}
                  disabled={isBusy}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-[#FF5555]/40 text-[#FF5555] hover:bg-[#FF5555]/10"
                >
                  <Ban className="w-3 h-3 inline mr-1" />Reject
                </button>
                <button
                  onClick={() => updateStatus(order._id, 'ACCEPTED')}
                  disabled={isBusy}
                  className="btn-lime px-3.5 py-1.5 text-xs font-bold rounded-xl shadow-[0_2px_8px_rgba(143, 255, 0,0.2)]"
                >
                  Accept Order
                </button>
              </>
            )}
            {order.status === 'ACCEPTED' && (
              <>
                <button
                  onClick={() => updateStatus(order._id, 'REJECTED')}
                  disabled={isBusy}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-[#FF5555]/40 text-[#FF5555] hover:bg-[#FF5555]/10"
                >
                  Reject
                </button>
                <button
                  onClick={() => updateStatus(order._id, 'PREPARING')}
                  disabled={isBusy}
                  className="btn-lime px-3.5 py-1.5 text-xs font-bold rounded-xl shadow-[0_2px_8px_rgba(143, 255, 0,0.2)]"
                >
                  Start Cooking
                </button>
              </>
            )}
            {order.status === 'PREPARING' && (
              <button
                onClick={() => updateStatus(order._id, 'READY')}
                disabled={isBusy}
                className="btn-lime px-3.5 py-1.5 text-xs font-black rounded-xl shadow-[0_2px_12px_rgba(143, 255, 0,0.3)]"
              >
                Mark as Ready
              </button>
            )}
            {order.status === 'READY' && (
              <button
                onClick={() => updateStatus(order._id, 'COMPLETED')}
                disabled={isBusy || blocksCompletion}
                title={blocksCompletion ? 'Digital payment must be completed before handover' : 'Mark order completed'}
                className={`btn-secondary px-3.5 py-1.5 text-xs font-bold rounded-xl border ${
                  blocksCompletion
                    ? 'text-[#929B90] border-[#263323] opacity-60 cursor-not-allowed'
                    : 'text-[#8FFF00] border-[#8FFF00]/40'
                }`}
              >
                {blocksCompletion ? 'Awaiting Payment' : 'Verify & Hand Over'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'orders',
      label: 'Live Orders',
      icon: ShoppingBag,
      count: pendingOrders.length + acceptedOrders.length + preparingOrders.length + readyOrders.length,
    },
    { id: 'menu', label: 'Menu Management', icon: UtensilsCrossed },
    { id: 'inventory', label: 'Inventory', icon: Boxes, badge: 'Stock Track' },
    { id: 'recipes', label: 'Recipes', icon: BookOpen },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'staff', label: 'Staff', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] flex flex-col md:flex-row">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-[#101710] border-r border-[#263323] shrink-0 p-5 flex flex-col justify-between">
        <div className="space-y-6">
          {/* Outlet Logo & Title */}
          <div className="space-y-3 pb-5 border-b border-[#263323]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#151F15] border border-[#1B261B] flex items-center justify-center text-[#8FFF00] shadow-inner shrink-0">
                <ChefHat className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-black text-base text-[#F5F7F2] leading-tight truncate">
                  {selectedShop?.name || 'No Outlet Assigned'}
                </h2>
                <p className="text-[10px] text-[#929B90] font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      selectedShop?.isOpen ? 'bg-[#8FFF00]' : 'bg-[#FF5555]'
                    }`}
                  ></span>
                  {selectedShop ? (selectedShop.isOpen ? 'Open' : 'Closed') : 'Offline'}
                </p>
              </div>
            </div>

            {myShops.length > 1 && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#929B90] mb-1">
                  Active Outlet ({myShops.length})
                </label>
                <select
                  value={selectedShopId}
                  onChange={(e) => setSelectedShopId(e.target.value)}
                  className="w-full bg-[#151F15] border border-[#263323] text-[#F5F7F2] text-xs font-bold rounded-xl px-3 py-2 focus:border-[#8FFF00] outline-none"
                >
                  {myShops.map((shop) => (
                    <option key={shop._id} value={shop._id}>
                      {shop.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#151F15] text-[#8FFF00] border border-[#1B261B] shadow-[0_0_15px_rgba(143, 255, 0,0.15)]'
                      : 'text-[#B1B9AF] hover:text-[#F5F7F2] hover:bg-[#151F15]/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#8FFF00]' : 'text-[#929B90]'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="bg-[#8FFF00] text-[#050705] text-[10px] font-black px-2 py-0.2 rounded-full">
                      {item.count}
                    </span>
                  )}
                  {item.badge && (
                    <span className="bg-[#FFB547]/20 text-[#FFB547] text-[9px] font-bold px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Canteen Status Footer */}
        <div className="pt-6 border-t border-[#263323] mt-6">
          <div className="bg-[#151F15] p-3 rounded-xl border border-[#263323] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#929B90]">Canteen Status</span>
              <span
                className={`font-bold uppercase text-[10px] ${
                  selectedShop?.isOpen ? 'text-[#8FFF00]' : 'text-[#FF5555]'
                }`}
              >
                {selectedShop?.isOpen ? 'OPEN FOR ORDERS' : 'CLOSED'}
              </span>
            </div>
            {selectedShop && (
              <button
                onClick={toggleShopOpenState}
                disabled={togglingShop}
                className="w-full py-1.5 px-2 rounded-lg text-[11px] font-bold bg-[#101710] border border-[#263323] hover:border-[#8FFF00] text-[#F5F7F2] flex items-center justify-center gap-1.5 transition"
              >
                <Power className="w-3 h-3 text-[#8FFF00]" />
                {togglingShop
                  ? 'Updating...'
                  : selectedShop.isOpen
                    ? 'Set Outlet Closed'
                    : 'Open Outlet'}
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-6 sm:p-8 lg:p-10 space-y-8 overflow-y-auto">
        {apiError && (
          <div className="bg-[#151F15] border border-[#FF5555]/40 text-[#FF5555] rounded-2xl p-4 flex items-center gap-3 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-[#263323]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Outlet Management Suite
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#F5F7F2] tracking-tight">
              {activeTab === 'overview' && 'Kitchen Operations Overview'}
              {activeTab === 'orders' && 'Real-Time Order Kanban Board'}
              {activeTab === 'menu' && 'Menu & Availability Management'}
              {activeTab === 'inventory' && 'Smart Inventory & Stock Control'}
              {activeTab === 'analytics' && 'Canteen Sales & Revenue Analytics'}
              {['recipes', 'suppliers', 'reports', 'staff', 'settings'].includes(activeTab) &&
                `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Control`}
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {myShops.length > 1 && (
              <button
                onClick={() => setShowAllOwnedOutlets((prev) => !prev)}
                className="btn-secondary px-3 py-2 text-xs font-bold rounded-xl"
              >
                {showAllOwnedOutlets ? 'Scope: All My Outlets' : `Scope: ${selectedShop?.name || 'Selected'}`}
              </button>
            )}
            <button
              onClick={() => fetchDashboardData(true)}
              className="btn-secondary px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#8FFF00] ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Sync Live'}
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className="btn-lime px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 shadow-[0_2px_10px_rgba(143, 255, 0,0.25)]"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Live Queue ({pendingOrders.length + acceptedOrders.length + preparingOrders.length})
            </button>
          </div>
        </div>

        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Live Orders</span>
                <p className="font-display font-black text-2xl text-[#F5F7F2] mt-1">{totalOrdersCount}</p>
                <span className="text-[10px] text-[#8FFF00] mt-1 block font-semibold">
                  {completedOrders.length} completed
                </span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFB547]">Pending Approval</span>
                <p className="font-display font-black text-2xl text-[#FFB547] mt-1">{pendingOrders.length}</p>
                <span className="text-[10px] text-[#929B90] mt-1 block">Awaiting kitchen</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8FFF00]">Preparing Orders</span>
                <p className="font-display font-black text-2xl text-[#8FFF00] mt-1">{preparingOrders.length}</p>
                <span className="text-[10px] text-[#929B90] mt-1 block">On active grills</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#67A6C8]">Ready for Pickup</span>
                <p className="font-display font-black text-2xl text-[#67A6C8] mt-1">{readyOrders.length}</p>
                <span className="text-[10px] text-[#929B90] mt-1 block">At fast counter</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Order Revenue</span>
                <p className="font-display font-black text-2xl text-[#8FFF00] mt-1">₹{todayRevenue}</p>
                <span className="text-[10px] text-[#929B90] mt-1 block">Persisted orders total</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Avg Order Value</span>
                <p className="font-display font-black text-2xl text-[#F5F7F2] mt-1">₹{avgOrderValue}</p>
                <span className="text-[10px] text-[#929B90] mt-1 block">Per ticket</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-[#263323]">
                  <div>
                    <h3 className="font-display font-bold text-base text-[#F5F7F2]">Order Status Distribution</h3>
                    <p className="text-xs text-[#929B90]">Real-time count by fulfillment stage</p>
                  </div>
                  <span className="text-xs font-mono text-[#8FFF00]">
                    Menu SKUs: {menuItems.length}
                  </span>
                </div>

                <div className="h-56 flex items-end justify-between gap-4 pt-6 pb-2 px-4">
                  {[
                    { label: 'Pending', count: pendingOrders.length, highlight: false },
                    { label: 'Accepted', count: acceptedOrders.length, highlight: false },
                    { label: 'Preparing', count: preparingOrders.length, highlight: true },
                    { label: 'Ready', count: readyOrders.length, highlight: true },
                    { label: 'Completed', count: completedOrders.length, highlight: false },
                  ].map((stage, i) => {
                    const maxCount = Math.max(
                      1,
                      pendingOrders.length,
                      acceptedOrders.length,
                      preparingOrders.length,
                      readyOrders.length,
                      completedOrders.length
                    );
                    const pct = stage.count === 0 ? 6 : Math.round((stage.count / maxCount) * 100);
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                        <div className="text-xs font-mono font-bold text-[#F5F7F2]">{stage.count}</div>
                        <div className="w-full bg-[#151F15] rounded-t-lg h-full flex items-end overflow-hidden">
                          <div
                            className={`w-full rounded-t-lg transition-all duration-500 ${
                              stage.highlight
                                ? 'bg-gradient-to-t from-[#70D900] to-[#8FFF00]'
                                : 'bg-[#263323] group-hover:bg-[#8FFF00]/60'
                            }`}
                            style={{ height: `${pct}%` }}
                          ></div>
                        </div>
                        <span className="text-[10px] font-semibold text-[#929B90] whitespace-nowrap">
                          {stage.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-xl space-y-4">
                <h3 className="font-display font-bold text-base text-[#F5F7F2]">Top Ordered Items</h3>
                <p className="text-xs text-[#929B90]">Calculated from active outlet orders</p>

                {topItems.length === 0 ? (
                  <p className="text-xs text-[#929B90] py-8 text-center">
                    No persisted orders yet for this outlet.
                  </p>
                ) : (
                  <div className="space-y-3 pt-2">
                    {topItems.map((prod, i) => (
                      <div key={i} className="p-3 bg-[#151F15] rounded-xl border border-[#263323] space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-[#F5F7F2] truncate pr-2">{prod.name}</span>
                          <span className="font-mono text-[#8FFF00] font-bold">₹{prod.revenue}</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#101710] rounded-full overflow-hidden">
                          <div className="bg-[#8FFF00] h-full rounded-full" style={{ width: prod.percent }}></div>
                        </div>
                        <div className="flex justify-between text-[10px] text-[#929B90]">
                          <span>{prod.sold} units</span>
                          <span>Persisted Data</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-[#F5F7F2] flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#8FFF00]" /> Urgent Cooking Queue
                </h3>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold text-[#8FFF00] hover:underline"
                >
                  View Full Kanban Board →
                </button>
              </div>

              {pendingOrders.length + acceptedOrders.length + preparingOrders.length === 0 ? (
                <div className="bg-[#101710] border border-[#263323] rounded-2xl p-6 text-center text-xs text-[#929B90]">
                  No pending or preparing orders in queue right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {[...pendingOrders, ...acceptedOrders, ...preparingOrders].slice(0, 3).map(renderOrderCard)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. LIVE ORDERS BOARD */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {['ALL', 'PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'].map((f) => (
                <button
                  key={f}
                  onClick={() => setOrderFilter(f)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                    orderFilter === f
                      ? 'bg-[#8FFF00] text-[#050705] border-[#8FFF00] shadow-[0_0_12px_rgba(143, 255, 0,0.3)]'
                      : 'bg-[#101710] text-[#B1B9AF] hover:text-[#F5F7F2] border-[#263323]'
                  }`}
                >
                  {f === 'ALL' ? 'All Orders' : f}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(orderFilter === 'ALL' || orderFilter === 'PENDING') && (
                <div className="bg-[#101710]/60 border border-[#263323] rounded-2xl p-4 space-y-4 flex flex-col">
                  <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
                    <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#FFB547] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#FFB547]"></span>
                      New Tickets ({pendingOrders.length})
                    </h3>
                  </div>
                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {pendingOrders.length === 0 ? (
                      <p className="text-xs text-[#929B90] text-center py-8">No new tickets</p>
                    ) : (
                      pendingOrders.map(renderOrderCard)
                    )}
                  </div>
                </div>
              )}

              {(orderFilter === 'ALL' || orderFilter === 'ACCEPTED') && (
                <div className="bg-[#101710]/60 border border-[#263323] rounded-2xl p-4 space-y-4 flex flex-col">
                  <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
                    <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#67A6C8] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#67A6C8]"></span>
                      Accepted ({acceptedOrders.length})
                    </h3>
                  </div>
                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {acceptedOrders.length === 0 ? (
                      <p className="text-xs text-[#929B90] text-center py-8">No accepted tickets</p>
                    ) : (
                      acceptedOrders.map(renderOrderCard)
                    )}
                  </div>
                </div>
              )}

              {(orderFilter === 'ALL' || orderFilter === 'PREPARING') && (
                <div className="bg-[#101710]/60 border border-[#263323] rounded-2xl p-4 space-y-4 flex flex-col">
                  <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
                    <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#8FFF00] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#8FFF00] animate-ping"></span>
                      Cooking Now ({preparingOrders.length})
                    </h3>
                  </div>
                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {preparingOrders.length === 0 ? (
                      <p className="text-xs text-[#929B90] text-center py-8">No tickets on grills</p>
                    ) : (
                      preparingOrders.map(renderOrderCard)
                    )}
                  </div>
                </div>
              )}

              {(orderFilter === 'ALL' || orderFilter === 'READY') && (
                <div className="bg-[#101710]/60 border border-[#263323] rounded-2xl p-4 space-y-4 flex flex-col">
                  <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
                    <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#F5F7F2] flex items-center gap-1.5">
                      <PackageCheck className="w-3.5 h-3.5 text-[#8FFF00]" />
                      Ready for Pickup ({readyOrders.length})
                    </h3>
                  </div>
                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {readyOrders.length === 0 ? (
                      <p className="text-xs text-[#929B90] text-center py-8">No packed orders</p>
                    ) : (
                      readyOrders.map(renderOrderCard)
                    )}
                  </div>
                </div>
              )}

              {orderFilter === 'COMPLETED' && (
                <div className="lg:col-span-4 bg-[#101710]/60 border border-[#263323] rounded-2xl p-4 space-y-4">
                  <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#B1B9AF]">
                    Completed Orders ({completedOrders.length})
                  </h3>
                  {completedOrders.length === 0 ? (
                    <p className="text-xs text-[#929B90] text-center py-8">No completed orders yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {completedOrders.map(renderOrderCard)}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. INVENTORY MANAGEMENT TAB */}
        {activeTab === 'inventory' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Total Items</span>
                <p className="font-display font-black text-2xl text-[#F5F7F2] mt-1">{inventoryList.length}</p>
                <span className="text-[10px] text-[#929B90] mt-1 block">Kitchen ingredients</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8FFF00]">Available Stock</span>
                <p className="font-display font-black text-2xl text-[#8FFF00] mt-1">
                  {inventoryList.filter((i) => i.status === 'IN_STOCK').length}
                </p>
                <span className="text-[10px] text-[#8FFF00] mt-1 block">Optimal levels</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFB547]">Low Stock</span>
                <p className="font-display font-black text-2xl text-[#FFB547] mt-1">
                  {inventoryList.filter((i) => i.status === 'LOW_STOCK').length}
                </p>
                <span className="text-[10px] text-[#FFB547] mt-1 block">Reorder suggested</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5555]">Out of Stock</span>
                <p className="font-display font-black text-2xl text-[#FF5555] mt-1">
                  {inventoryList.filter((i) => i.status === 'OUT_OF_STOCK').length}
                </p>
                <span className="text-[10px] text-[#FF5555] mt-1 block">Critical issue</span>
              </div>

              <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Active Menu SKUs</span>
                <p className="font-display font-black text-2xl text-[#F5F7F2] mt-1">
                  {menuItems.filter((m) => m.isAvailable !== false).length}
                </p>
                <span className="text-[10px] text-[#929B90] mt-1 block">Persisted in DB</span>
              </div>
            </div>

            <div className="bg-[#101710] border border-[#263323] rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-[#263323] flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-base text-[#F5F7F2]">Stock & Ingredient Management</h3>
                  <p className="text-xs text-[#929B90]">Kitchen prep ingredient checklist</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#151F15] text-[#929B90] uppercase font-bold text-[10px] tracking-wider border-b border-[#263323]">
                    <tr>
                      <th className="py-3 px-5">Ingredient / Item</th>
                      <th className="py-3 px-5">Category</th>
                      <th className="py-3 px-5">Current Stock</th>
                      <th className="py-3 px-5">Min Required</th>
                      <th className="py-3 px-5">Stock Status</th>
                      <th className="py-3 px-5 text-right">Quick Restock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#263323]">
                    {inventoryList.map((item) => (
                      <tr key={item.id} className="hover:bg-[#151F15]/50 transition-colors">
                        <td className="py-3.5 px-5 font-bold text-[#F5F7F2]">{item.name}</td>
                        <td className="py-3.5 px-5 text-[#B1B9AF]">{item.category}</td>
                        <td className="py-3.5 px-5 font-mono font-bold text-[#F5F7F2]">{item.stock} {item.unit}</td>
                        <td className="py-3.5 px-5 text-[#929B90] font-mono">{item.minRequired} {item.unit}</td>
                        <td className="py-3.5 px-5">
                          {item.status === 'IN_STOCK' && (
                            <span className="bg-[#151F15] text-[#8FFF00] border border-[#1B261B] px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                              NORMAL
                            </span>
                          )}
                          {item.status === 'LOW_STOCK' && (
                            <span className="bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                              LOW STOCK
                            </span>
                          )}
                          {item.status === 'OUT_OF_STOCK' && (
                            <span className="bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                              OUT OF STOCK
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            onClick={() => restockInventoryItem(item.id)}
                            className="btn-secondary px-3 py-1 rounded-lg text-xs font-bold text-[#8FFF00] hover:border-[#8FFF00]"
                          >
                            + Restock
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. MENU MANAGEMENT TAB */}
        {activeTab === 'menu' && (
          <div className="space-y-6">
            <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-2xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#263323] gap-4">
                <div>
                  <h3 className="font-display font-bold text-base text-[#F5F7F2]">
                    Persisted Menu — {selectedShop?.name || 'No Outlet Selected'}
                  </h3>
                  <p className="text-xs text-[#929B90]">
                    Add dishes, update prices, or toggle real-time availability
                  </p>
                </div>
                <button
                  onClick={openAddDishModal}
                  disabled={!selectedShopId}
                  className="btn-lime px-4 py-2 text-xs font-bold rounded-xl shadow-[0_2px_8px_rgba(143, 255, 0,0.2)] flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New Menu Item
                </button>
              </div>

              {menuItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#929B90]">
                  No persisted menu items found for this outlet yet. Click "+ Add New Menu Item" to create one.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {menuItems.map((dish) => {
                    const isAvailable = dish.isAvailable !== false;
                    const soldCount = itemCountByName.counts.get(dish.name) || 0;
                    return (
                      <div
                        key={dish._id}
                        className="p-4 bg-[#151F15] border border-[#263323] rounded-2xl flex flex-col justify-between space-y-3 hover:border-[#1B261B] transition-all"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase font-bold text-[#8FFF00] truncate">
                              {dish.category || 'Menu Item'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                isAvailable
                                  ? 'bg-[#8FFF00]/20 text-[#8FFF00]'
                                  : 'bg-[#FF5555]/20 text-[#FF5555]'
                              }`}
                            >
                              {isAvailable ? 'IN STOCK' : 'SOLD OUT'}
                            </span>
                          </div>
                          <h4 className="font-display font-bold text-base text-[#F5F7F2] mt-1">{dish.name}</h4>
                          <p className="font-display font-black text-lg text-[#F5F7F2] mt-1">₹{dish.price}</p>
                          <p className="text-[11px] text-[#929B90] mt-0.5">{soldCount} ordered</p>
                        </div>

                        <div className="pt-3 border-t border-[#263323] flex items-center justify-between gap-2">
                          <button
                            onClick={() => toggleMenuItemStock(dish)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                              isAvailable
                                ? 'bg-[#101710] text-[#FF5555] border border-[#FF5555]/40 hover:bg-[#FF5555]/10'
                                : 'bg-[#8FFF00] text-[#050705] shadow-[0_0_10px_rgba(143, 255, 0,0.3)]'
                            }`}
                          >
                            {isAvailable ? 'Mark Sold Out' : 'Mark Available'}
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditDishModal(dish)}
                              className="p-1.5 text-[#929B90] hover:text-[#F5F7F2] rounded-lg hover:bg-[#101710]"
                              title="Edit dish"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteDish(dish)}
                              className="p-1.5 text-[#929B90] hover:text-[#FF5555] rounded-lg hover:bg-[#101710]"
                              title="Delete dish"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. SETTINGS & OTHER CONSOLE TABS */}
        {activeTab === 'settings' && (
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 shadow-xl max-w-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#263323] pb-4">
              <div>
                <h3 className="font-display font-bold text-xl text-[#F5F7F2]">
                  {selectedShop?.name || 'Outlet'} Settings
                </h3>
                <p className="text-xs text-[#929B90]">Configure prep time, description, and ordering availability</p>
              </div>
              {selectedShop && (
                <button
                  onClick={toggleShopOpenState}
                  disabled={togglingShop}
                  className={`px-4 py-2 rounded-xl text-xs font-bold ${
                    selectedShop.isOpen
                      ? 'bg-[#8FFF00] text-[#050705]'
                      : 'bg-[#FF5555]/20 text-[#FF5555] border border-[#FF5555]/40'
                  }`}
                >
                  {selectedShop.isOpen ? 'OPEN' : 'CLOSED'}
                </button>
              )}
            </div>

            {selectedShop ? (
              <form onSubmit={saveShopSettings} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                    Estimated Preparation Time (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={prepTimeDraft}
                    onChange={(e) => setPrepTimeDraft(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#B1B9AF] mb-1.5">
                    Outlet Description
                  </label>
                  <textarea
                    rows={3}
                    value={descriptionDraft}
                    onChange={(e) => setDescriptionDraft(e.target.value)}
                    className="input-field"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingShopSettings}
                  className="btn-lime px-6 py-2.5 text-xs font-bold rounded-xl"
                >
                  {savingShopSettings ? 'Saving...' : 'Save Outlet Settings'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#929B90]">No active outlet assigned to this vendor account.</p>
            )}
          </div>
        )}

        {['analytics', 'recipes', 'suppliers', 'reports', 'staff'].includes(activeTab) && (
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-8 text-center space-y-4 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-[#151F15] border border-[#1B261B] flex items-center justify-center text-[#8FFF00] mx-auto">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="font-display font-bold text-xl text-[#F5F7F2] capitalize">{activeTab} Console Active</h3>
            <p className="text-xs text-[#B1B9AF] max-w-md mx-auto">
              {selectedShop?.name || 'Your outlet'} currently has {totalOrdersCount} synced orders (₹{todayRevenue} revenue) and {menuItems.length} persisted menu items.
            </p>
            <div className="pt-2">
              <button onClick={() => setActiveTab('overview')} className="btn-lime px-5 py-2 text-xs font-bold rounded-xl">
                Return to Overview
              </button>
            </div>
          </div>
        )}
      </main>

      {/* MENU ITEM ADD/EDIT MODAL */}
      {dishModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
              <h3 className="font-display font-bold text-lg text-[#F5F7F2]">
                {editingDishId ? 'Edit Menu Item' : 'Add New Menu Item'}
              </h3>
              <button
                onClick={() => setDishModalOpen(false)}
                className="p-1.5 text-[#929B90] hover:text-[#F5F7F2] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#B1B9AF] mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={dishForm.name}
                  onChange={(e) => setDishForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="input-field"
                  placeholder="e.g. Signature Cold Coffee"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#B1B9AF] mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={dishForm.price}
                    onChange={(e) => setDishForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="input-field"
                    placeholder="75"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#B1B9AF] mb-1">Category</label>
                  <input
                    type="text"
                    value={dishForm.category}
                    onChange={(e) => setDishForm((prev) => ({ ...prev, category: e.target.value }))}
                    className="input-field"
                    placeholder="Beverages"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#B1B9AF] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={dishForm.description}
                  onChange={(e) => setDishForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="input-field"
                  placeholder="Optional description"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#B1B9AF]">
                <input
                  type="checkbox"
                  checked={dishForm.isAvailable}
                  onChange={(e) => setDishForm((prev) => ({ ...prev, isAvailable: e.target.checked }))}
                />
                Available for immediate ordering
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDishModalOpen(false)}
                  className="btn-secondary px-4 py-2 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDish}
                  className="btn-lime px-5 py-2 text-xs font-bold rounded-xl"
                >
                  {savingDish ? 'Saving...' : editingDishId ? 'Save Changes' : 'Create Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;
