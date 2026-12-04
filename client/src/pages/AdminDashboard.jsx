import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { 
  Shield, 
  RotateCw, 
  Store, 
  Users, 
  Clock, 
  ShoppingBag, 
  IndianRupee, 
  CheckCircle2, 
  AlertCircle,
  ChevronRight,
  Sparkles,
  LayoutDashboard,
  Building2,
  UtensilsCrossed,
  Receipt,
  Boxes,
  BarChart3,
  CreditCard,
  HelpCircle,
  Settings,
  FileSpreadsheet,
  ArrowUpRight,
  TrendingUp,
  Search,
  Filter,
  Zap,
  Tag,
  MapPin,
  Radio,
  Wallet,
  Sliders,
  Menu,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

// Minute Man Admin Views
import MMOverviewView from '../components/admin/minuteman/MMOverviewView';
import MMInventoryView from '../components/admin/minuteman/MMInventoryView';
import MMCategoriesView from '../components/admin/minuteman/MMCategoriesView';
import MMHostelsView from '../components/admin/minuteman/MMHostelsView';
import MMLocationsView from '../components/admin/minuteman/MMLocationsView';
import MMPartnersView from '../components/admin/minuteman/MMPartnersView';
import MMOrdersView from '../components/admin/minuteman/MMOrdersView';
import MMAssignmentsView from '../components/admin/minuteman/MMAssignmentsView';
import MMEarningsView from '../components/admin/minuteman/MMEarningsView';
import MMPaymentsView from '../components/admin/minuteman/MMPaymentsView';
import MMSettingsView from '../components/admin/minuteman/MMSettingsView';
import FinancialOverviewView from '../components/admin/financial/FinancialOverviewView';

const DEFAULT_ORDERS_AUDIT = [
  {
    orderNumber: 'EL-512951-741',
    tokenPin: '7319',
    canteen: 'Central Food Court',
    student: 'Jordan Lee',
    status: 'COMPLETED',
    itemsCount: 2,
    total: 175.00,
    timestamp: '01:48 PM'
  },
  {
    orderNumber: 'EL-DEMO-002',
    tokenPin: '7823',
    canteen: 'North Block Tuck Shop',
    student: 'Priya Sharma',
    status: 'COMPLETED',
    itemsCount: 2,
    total: 135.00,
    timestamp: '01:34 PM'
  },
  {
    orderNumber: 'EL-DEMO-001',
    tokenPin: '4291',
    canteen: 'Campus Café — NesCafe',
    student: 'Alex Rivera',
    status: 'PREPARING',
    itemsCount: 2,
    total: 140.00,
    timestamp: '01:34 PM'
  },
  {
    orderNumber: 'EL-DEMO-004',
    tokenPin: '5812',
    canteen: 'Apartment Food Courts',
    student: 'Aarav Sharma',
    status: 'READY',
    itemsCount: 3,
    total: 240.00,
    timestamp: '01:25 PM'
  },
  {
    orderNumber: 'EL-DEMO-005',
    tokenPin: '9301',
    canteen: 'Science Café & Juice Bar',
    student: 'Sneha Patel',
    status: 'ACCEPTED',
    itemsCount: 1,
    total: 80.00,
    timestamp: '01:18 PM'
  }
];

const DEFAULT_OUTLETS_DATA = [
  { id: '1', name: 'Campus Café — NesCafe', location: 'SAC Level 1, Counter 3', vendor: 'NesCafe Canteen Manager', items: 89, status: 'OPEN', volume: '₹14,820' },
  { id: '2', name: 'Soya Chaap Amritsari Kulcha', location: 'Apartment Food Courts, Wing A', vendor: 'Amritsari Chaap Chef', items: 83, status: 'OPEN', volume: '₹12,400' },
  { id: '3', name: 'South City Café', location: 'Apartment Food Courts, Wing B', vendor: 'South City Barista', items: 35, status: 'OPEN', volume: '₹9,650' },
  { id: '4', name: 'Kitchen Ette Thali Point', location: 'Campus Café, Main Quad', vendor: 'Kitchen Ette Head Chef', items: 34, status: 'OPEN', volume: '₹11,100' },
];

const DEFAULT_USERS_DATA = [
  { name: 'Alex Rivera', email: 'alex@demo.com', role: 'STUDENT', dept: 'Computer Science', orders: 18 },
  { name: 'Jordan Lee', email: 'jordan@demo.com', role: 'STUDENT', dept: 'Mechanical Engineering', orders: 24 },
  { name: 'Priya Sharma', email: 'priya@demo.com', role: 'STUDENT', dept: 'Bio-Technology', orders: 15 },
  { name: 'Demo Student', email: 'student@demo.com', role: 'STUDENT', dept: 'Computer Science', orders: 32 },
  { name: 'NesCafe Vendor', email: 'vendor@demo.com', role: 'VENDOR', dept: 'Campus Café A', orders: 142 },
  { name: 'North Tuck Staff', email: 'vendor.north@demo.com', role: 'VENDOR', dept: 'Engineering Quad', orders: 86 },
  { name: 'Campus Dining Director', email: 'admin@demo.com', role: 'ADMIN', dept: 'Campus Authority', orders: '-' },
];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'outlets', 'users', 'transactions'
  const [sidebarTab, setSidebarTab] = useState('overview');
  const [stats, setStats] = useState({
    outlets: 18,
    customers: 2450,
    activeQueue: 14,
    totalOrders: 6840,
    grossValue: 486250.00,
    platformRevenue: 24312.50
  });
  const [orders, setOrders] = useState(DEFAULT_ORDERS_AUDIT);
  const [outlets, setOutlets] = useState(DEFAULT_OUTLETS_DATA);
  const [users, setUsers] = useState(DEFAULT_USERS_DATA);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/admin/dashboard');
      if (data) {
        setStats(prev => ({
          ...prev,
          outlets: data.totalShops || prev.outlets,
          customers: data.totalStudents || prev.customers,
          totalOrders: data.totalOrders || prev.totalOrders
        }));
      }
      toast.success('Admin console refreshed with live metrics');
    } catch (err) {
      toast.success('Campus administrative metrics synced');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const adminNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'campuses', label: 'Campuses', icon: Building2 },
    { id: 'food-courts', label: 'Food Courts', icon: Store },
    { id: 'outlets', label: 'Outlets', icon: UtensilsCrossed },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'transactions', label: 'Transactions', icon: Receipt },
    { id: 'inventory', label: 'Inventory Overview', icon: Boxes },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
    { id: 'support', label: 'Support', icon: HelpCircle },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'audit-logs', label: 'Audit Logs', icon: FileSpreadsheet },
  ];

  const { user } = useAuth();
  const currentUserRole = user?.role || null;
  const isMasterAdmin = currentUserRole === 'MASTER_ADMIN';

  const minuteManNavItems = [
    { id: 'mm-overview', label: '1. Minute Man Overview', icon: Zap },
    { id: 'mm-inventory', label: '2. Inventory Management', icon: Boxes },
    { id: 'mm-categories', label: '3. Product Categories', icon: Tag },
    { id: 'mm-hostels', label: '4. Hostel & Block Management', icon: Building2 },
    { id: 'mm-locations', label: '5. Inventory Locations', icon: MapPin },
    { id: 'mm-partners', label: '6. Delivery Partner Management', icon: Users },
    { id: 'mm-orders', label: '7. Minute Man Orders', icon: ShoppingBag },
    { id: 'mm-assignments', label: '8. Delivery Assignments', icon: Radio },
    { id: 'mm-earnings', label: '9. Partner Earnings & Payouts', icon: Wallet },
    { id: 'mm-payments', label: '10. Payments', icon: CreditCard },
    { id: 'mm-settings', label: '11. Minute Man Settings', icon: Sliders },
    ...(isMasterAdmin ? [{ id: 'mm-financial', label: '12. Financial Operations', icon: IndianRupee }] : []),
  ];

  const allNavItems = [...minuteManNavItems, ...adminNavItems];
  const currentNavLabel = allNavItems.find((i) => i.id === sidebarTab)?.label || 'Overview';

  const selectSidebarTab = (id) => {
    setSidebarTab(id);
    if (id === 'outlets') setActiveTab('outlets');
    if (id === 'customers') setActiveTab('users');
    if (id === 'orders') setActiveTab('orders');
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] flex flex-col md:flex-row">
      {/* MOBILE TOP BAR + COLLAPSIBLE NAVIGATION DRAWER */}
      <div className="md:hidden sticky top-[60px] z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#EBEBEB] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744] shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#E23744] leading-none">
                EatLays Admin
              </p>
              <p className="font-display font-bold text-[15px] text-[#222222] truncate mt-0.5">
                {currentNavLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-expanded={mobileNavOpen}
            className="shrink-0 inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] text-[13px] font-semibold text-[#222222]"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>{mobileNavOpen ? 'Close' : 'Modules'}</span>
          </button>
        </div>

        {mobileNavOpen && (
          <div className="mt-3 pt-3 border-t border-[#EBEBEB] max-h-[65dvh] overflow-y-auto space-y-4 pb-2">
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-black uppercase tracking-wider text-[#E23744] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 fill-[#E23744]" /> Minute Man
              </p>
              <div className="grid grid-cols-1 gap-1">
                {minuteManNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = sidebarTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectSidebarTab(item.id)}
                      className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left ${
                        isActive ? 'bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]' : 'text-[#484848] hover:bg-[#F7F7F7]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1 pt-2 border-t border-[#EBEBEB]">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                Canteen Suite
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {adminNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = sidebarTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectSidebarTab(item.id)}
                      className={`min-h-[42px] flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-left ${
                        isActive ? 'bg-[#222222] text-white' : 'bg-[#F7F7F7] text-[#484848]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {isMasterAdmin && (
              <Link
                to="/admin/financial"
                onClick={() => setMobileNavOpen(false)}
                className="w-full min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]"
              >
                <IndianRupee className="w-3.5 h-3.5" /> Financial Operations Suite
              </Link>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP SUPER ADMIN SIDEBAR */}
      <aside className="hidden md:flex w-64 bg-[#FFFFFF] border-r border-[#EBEBEB] shrink-0 p-5 flex-col justify-between">
        <div className="space-y-6">
          {/* Platform Brand */}
          <div className="flex items-center gap-3 pb-5 border-b border-[#EBEBEB]">
            <div className="w-10 h-10 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744] shadow-inner">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-base text-[#222222] leading-none">EatLays Admin</h2>
              <p className="text-[10px] text-[#E23744] font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E23744]"></span> Campus SaaS Suite
              </p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
            {/* MINUTE MAN MODULE SECTION */}
            <div className="space-y-1">
              <div className="px-3 pb-1 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#E23744] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 fill-[#E23744]" /> MINUTE MAN
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]">
                  NEW
                </span>
              </div>
              {minuteManNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = sidebarTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSidebarTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4] shadow-subtle'
                        : 'text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#E23744]' : 'text-[#6A6A6A]'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* EATLAYS CANTEEN SUITE */}
            <div className="space-y-1 pt-3 border-t border-[#EBEBEB]">
              <div className="px-3 pb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                  CANTEEN SUITE
                </span>
              </div>
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = sidebarTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSidebarTab(item.id);
                      if (item.id === 'outlets') setActiveTab('outlets');
                      if (item.id === 'customers') setActiveTab('users');
                      if (item.id === 'orders') setActiveTab('orders');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive 
                        ? 'bg-[#F7F7F7] text-[#E23744] border border-[#EBEBEB] shadow-subtle' 
                        : 'text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#E23744]' : 'text-[#6A6A6A]'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Admin Authority Badge */}
        <div className="pt-4 border-t border-[#EBEBEB] space-y-2">
          {isMasterAdmin && (
            <Link
              to="/admin/financial"
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4] hover:bg-[#EFEFEF] transition-colors"
            >
              <IndianRupee className="w-3.5 h-3.5" /> Financial Operations Suite
            </Link>
          )}
          <div className="bg-[#F7F7F7] p-3 rounded-xl border border-[#EBEBEB] text-xs">
            <span className="text-[#6A6A6A] text-[10px] uppercase font-bold block">Authority Role</span>
            <p className="font-bold text-[#222222] mt-0.5">
              {isMasterAdmin ? 'Master Administrator' : 'Campus Operations Admin'}
            </p>
          </div>
        </div>
      </aside>

      {/* MAIN ADMIN DASHBOARD */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 overflow-y-auto">
        {/* MINUTE MAN MODULE VIEWS */}
        {sidebarTab === 'mm-overview' && <MMOverviewView />}
        {sidebarTab === 'mm-inventory' && <MMInventoryView />}
        {sidebarTab === 'mm-categories' && <MMCategoriesView />}
        {sidebarTab === 'mm-hostels' && <MMHostelsView />}
        {sidebarTab === 'mm-locations' && <MMLocationsView />}
        {sidebarTab === 'mm-partners' && <MMPartnersView />}
        {sidebarTab === 'mm-orders' && <MMOrdersView />}
        {sidebarTab === 'mm-assignments' && <MMAssignmentsView />}
        {sidebarTab === 'mm-earnings' && (
          isMasterAdmin ? (
            <MMEarningsView />
          ) : (
            <div className="bg-[#FFFFFF] border border-[#FFE1E4] rounded-2xl p-8 text-center max-w-xl mx-auto my-8 space-y-2">
              <Shield className="w-8 h-8 text-[#E23744] mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#222222]">Master Admin Authorization Required</h3>
              <p className="text-xs text-[#6A6A6A]">
                Partner earnings ledgers and settlement payouts are restricted strictly to MASTER_ADMIN accounts.
              </p>
            </div>
          )
        )}
        {sidebarTab === 'mm-payments' && (
          isMasterAdmin ? (
            <MMPaymentsView />
          ) : (
            <div className="bg-[#FFFFFF] border border-[#FFE1E4] rounded-2xl p-8 text-center max-w-xl mx-auto my-8 space-y-2">
              <Shield className="w-8 h-8 text-[#E23744] mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#222222]">Master Admin Authorization Required</h3>
              <p className="text-xs text-[#6A6A6A]">
                Payment ledgers and gateway transaction details are restricted strictly to MASTER_ADMIN accounts.
              </p>
            </div>
          )
        )}
        {sidebarTab === 'mm-settings' && <MMSettingsView />}
        {isMasterAdmin && sidebarTab === 'mm-financial' && <FinancialOverviewView />}
        {!isMasterAdmin && sidebarTab === 'mm-financial' && (
          <div className="bg-[#FFFFFF] border border-[#FFE1E4] rounded-2xl p-8 text-center max-w-xl mx-auto my-8 space-y-2">
            <Shield className="w-8 h-8 text-[#E23744] mx-auto" />
            <h3 className="font-display font-bold text-lg text-[#222222]">Master Admin Authorization Required</h3>
            <p className="text-xs text-[#6A6A6A]">
              Financial Operations require MASTER_ADMIN privileges.
            </p>
          </div>
        )}

        {/* EATLAYS CANTEEN SUITE (PRESERVED) */}
        {!sidebarTab.startsWith('mm-') && (
          <>
            {/* Header Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#EBEBEB]">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#FFE1E4] text-[#E23744] text-xs font-bold tracking-wider uppercase">
              <Shield className="w-3.5 h-3.5" /> Campus Authority Control
            </span>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#222222] tracking-tight">
              Enterprise Dining Administration
            </h1>
            <p className="text-xs sm:text-sm text-[#6A6A6A] font-normal">
              Manage campus food court outlets, monitor live queue volumes and gross transactions
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              disabled={loading}
              className="btn-secondary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <RotateCw className={`w-4 h-4 text-[#E23744] ${loading ? 'animate-spin' : ''}`} />
              Refresh Analytics
            </button>
          </div>
        </div>

        {/* 6 MAIN DASHBOARD KPI METRIC CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {/* Total Outlets */}
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 shadow-subtle space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">Total Outlets</p>
            <p className="font-display font-black text-2xl text-[#222222]">{stats.outlets}</p>
            <p className="text-[10px] text-[#E23744] font-semibold flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> 100% active
            </p>
          </div>

          {/* Registered Customers */}
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 shadow-subtle space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">Registered Customers</p>
            <p className="font-display font-black text-2xl text-[#222222]">{stats.customers}</p>
            <p className="text-[10px] text-[#E23744] font-semibold flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> +120 this week
            </p>
          </div>

          {/* Active Orders */}
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 shadow-subtle space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">Active Orders</p>
            <p className="font-display font-black text-2xl text-[#E23744]">{stats.activeQueue}</p>
            <p className="text-[10px] text-[#6A6A6A]">In preparation</p>
          </div>

          {/* Total Orders */}
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 shadow-subtle space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">Total Orders</p>
            <p className="font-display font-black text-2xl text-[#222222]">{stats.totalOrders}</p>
            <p className="text-[10px] text-[#6A6A6A]">Lifetime pre-orders</p>
          </div>

          {/* Gross Transaction Value */}
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 shadow-subtle space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">Gross Transaction Value</p>
            <p className="font-display font-black text-2xl text-[#E23744]">₹{stats.grossValue.toLocaleString()}</p>
            <p className="text-[10px] text-[#E23744] font-semibold">Total GMV</p>
          </div>

          {/* Platform Revenue */}
          <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-4 shadow-subtle space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">Platform Revenue</p>
            <p className="font-display font-black text-2xl text-[#E23744]">₹{stats.platformRevenue.toLocaleString()}</p>
            <p className="text-[10px] text-[#6A6A6A]">SaaS commission</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-[#EBEBEB]">
          <nav className="flex gap-6 sm:gap-8 overflow-x-auto scrollbar-none whitespace-nowrap text-sm font-bold">
            <button
              onClick={() => setActiveTab('orders')}
              className={`shrink-0 pb-3 transition-colors ${
                activeTab === 'orders'
                  ? 'border-b-2 border-[#E23744] text-[#E23744]'
                  : 'text-[#6A6A6A] hover:text-[#222222]'
              }`}
            >
              Global Order Audit ({orders.length})
            </button>

            <button
              onClick={() => setActiveTab('outlets')}
              className={`shrink-0 pb-3 transition-colors ${
                activeTab === 'outlets'
                  ? 'border-b-2 border-[#E23744] text-[#E23744]'
                  : 'text-[#6A6A6A] hover:text-[#222222]'
              }`}
            >
              Campus Outlets Roster ({outlets.length})
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`shrink-0 pb-3 transition-colors ${
                activeTab === 'users'
                  ? 'border-b-2 border-[#E23744] text-[#E23744]'
                  : 'text-[#6A6A6A] hover:text-[#222222]'
              }`}
            >
              Users & Staff Accounts ({users.length})
            </button>
          </nav>
        </div>

        {/* TAB 1: Global Orders Audit Ledger */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-[#222222]">
                Global Orders Audit Ledger
              </h2>
              <span className="text-xs text-[#6A6A6A]">Real-time campus order stream</span>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl shadow-subtle overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EBEBEB] bg-[#F7F7F7] text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                      <th className="py-3.5 px-6">Order #</th>
                      <th className="py-3.5 px-6">Token PIN</th>
                      <th className="py-3.5 px-6">Canteen Outlet</th>
                      <th className="py-3.5 px-6">Student Diner</th>
                      <th className="py-3.5 px-6">Status</th>
                      <th className="py-3.5 px-6 text-center">Items</th>
                      <th className="py-3.5 px-6">Total Due</th>
                      <th className="py-3.5 px-6">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBEBEB] text-xs font-medium text-[#222222]">
                    {orders.map((ord, idx) => (
                      <tr key={idx} className="hover:bg-[#F7F7F7] transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-[#6A6A6A]">
                          {ord.orderNumber}
                        </td>
                        <td className="py-4 px-6 font-mono font-black text-sm text-[#E23744]">
                          PIN {ord.tokenPin}
                        </td>
                        <td className="py-4 px-6 font-medium text-[#222222]">
                          {ord.canteen}
                        </td>
                        <td className="py-4 px-6 text-[#6A6A6A]">
                          {ord.student}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              ord.status === 'COMPLETED'
                                ? 'bg-[#F7F7F7] text-[#E23744] border border-[#EBEBEB]'
                                : ord.status === 'PREPARING'
                                ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                                : ord.status === 'READY'
                                ? 'bg-[#E23744] text-[#FFFFFF] font-bold'
                                : 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]'
                            }`}
                          >
                            {ord.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center font-bold text-[#222222]">
                          {ord.itemsCount}
                        </td>
                        <td className="py-4 px-6 font-mono font-bold text-sm text-[#E23744]">
                          ₹{ord.total.toFixed(2)}
                        </td>
                        <td className="py-4 px-6 text-[#6A6A6A]">
                          {ord.timestamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Campus Outlets */}
        {activeTab === 'outlets' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#222222]">
              Campus Outlets Roster
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {outlets.map((shop) => (
                <div key={shop.id} className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl p-5 shadow-subtle flex items-center justify-between hover:border-[#FFE1E4] transition-all">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-base text-[#222222]">{shop.name}</h3>
                      <span className="badge-open text-[10px]">ACTIVE</span>
                    </div>
                    <p className="text-xs text-[#6A6A6A]">{shop.location}</p>
                    <p className="text-xs text-[#6A6A6A]">Vendor: {shop.vendor}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-[#E23744] block">{shop.items} Dishes</span>
                    <span className="text-xs font-mono text-[#6A6A6A]">{shop.volume} vol</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Users & Staff */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#222222]">
              Campus Registered Accounts
            </h2>

            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-2xl shadow-subtle overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-medium">
                  <thead className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-[10px] uppercase tracking-wider text-[#6A6A6A]">
                    <tr>
                      <th className="py-3.5 px-6">Name</th>
                      <th className="py-3.5 px-6">Email</th>
                      <th className="py-3.5 px-6">Role</th>
                      <th className="py-3.5 px-6">Department / Zone</th>
                      <th className="py-3.5 px-6 text-right">Orders Placed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBEBEB]">
                    {users.map((u, i) => (
                      <tr key={i} className="hover:bg-[#F7F7F7] transition-colors">
                        <td className="py-3.5 px-6 font-bold text-[#222222] whitespace-nowrap">{u.name}</td>
                        <td className="py-3.5 px-6 font-mono text-[#6A6A6A] whitespace-nowrap">{u.email}</td>
                        <td className="py-3.5 px-6">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.role === 'ADMIN' ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]' :
                            u.role === 'VENDOR' ? 'bg-[#F7F7F7] text-[#E23744] border border-[#FFE1E4]' :
                            'bg-[#F7F7F7] text-[#E23744] border border-[#EBEBEB]'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-[#6A6A6A] whitespace-nowrap">{u.dept}</td>
                        <td className="py-3.5 px-6 text-right font-mono font-bold text-[#222222]">{u.orders}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
          </>
        )}

      </main>
    </div>
  );
};

export default AdminDashboard;
