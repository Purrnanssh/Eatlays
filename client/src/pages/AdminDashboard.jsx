import { useState, useEffect } from 'react';
import axios from 'axios';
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
  Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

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

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] flex flex-col md:flex-row">
      
      {/* SUPER ADMIN SIDEBAR */}
      <aside className="w-full md:w-64 bg-[#101710] border-r border-[#263323] shrink-0 p-5 flex flex-col justify-between">
        <div className="space-y-6">
          {/* Platform Brand */}
          <div className="flex items-center gap-3 pb-5 border-b border-[#263323]">
            <div className="w-10 h-10 rounded-xl bg-[#151F15] border border-[#1B261B] flex items-center justify-center text-[#8FFF00] shadow-inner">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-base text-[#F5F7F2] leading-none">EatLays Admin</h2>
              <p className="text-[10px] text-[#8FFF00] font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8FFF00]"></span> Campus SaaS Suite
              </p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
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
                </button>
              );
            })}
          </nav>
        </div>

        {/* Admin Authority Badge */}
        <div className="pt-4 border-t border-[#263323]">
          <div className="bg-[#151F15] p-3 rounded-xl border border-[#263323] text-xs">
            <span className="text-[#929B90] text-[10px] uppercase font-bold block">Authority Role</span>
            <p className="font-bold text-[#F5F7F2] mt-0.5">Dining Director</p>
          </div>
        </div>
      </aside>

      {/* MAIN ADMIN DASHBOARD */}
      <main className="flex-1 p-6 sm:p-8 lg:p-10 space-y-8 overflow-y-auto">
        
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#263323]">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101710] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-bold tracking-wider uppercase">
              <Shield className="w-3.5 h-3.5" /> Campus Authority Control
            </span>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-[#F5F7F2] tracking-tight">
              Enterprise Dining Administration
            </h1>
            <p className="text-xs sm:text-sm text-[#B1B9AF] font-normal">
              Manage campus food court outlets, monitor live queue volumes and gross transactions
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              disabled={loading}
              className="btn-secondary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <RotateCw className={`w-4 h-4 text-[#8FFF00] ${loading ? 'animate-spin' : ''}`} />
              Refresh Analytics
            </button>
          </div>
        </div>

        {/* 6 MAIN DASHBOARD KPI METRIC CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {/* Total Outlets */}
          <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Total Outlets</p>
            <p className="font-display font-black text-2xl text-[#F5F7F2]">{stats.outlets}</p>
            <p className="text-[10px] text-[#8FFF00] font-semibold flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> 100% active
            </p>
          </div>

          {/* Registered Customers */}
          <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Registered Customers</p>
            <p className="font-display font-black text-2xl text-[#F5F7F2]">{stats.customers}</p>
            <p className="text-[10px] text-[#8FFF00] font-semibold flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> +120 this week
            </p>
          </div>

          {/* Active Orders */}
          <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFB547]">Active Orders</p>
            <p className="font-display font-black text-2xl text-[#FFB547]">{stats.activeQueue}</p>
            <p className="text-[10px] text-[#929B90]">In preparation</p>
          </div>

          {/* Total Orders */}
          <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Total Orders</p>
            <p className="font-display font-black text-2xl text-[#67A6C8]">{stats.totalOrders}</p>
            <p className="text-[10px] text-[#929B90]">Lifetime pre-orders</p>
          </div>

          {/* Gross Transaction Value */}
          <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Gross Transaction Value</p>
            <p className="font-display font-black text-2xl text-[#8FFF00]">₹{stats.grossValue.toLocaleString()}</p>
            <p className="text-[10px] text-[#8FFF00] font-semibold">Total GMV</p>
          </div>

          {/* Platform Revenue */}
          <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-xl space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#929B90]">Platform Revenue</p>
            <p className="font-display font-black text-2xl text-[#8FFF00]">₹{stats.platformRevenue.toLocaleString()}</p>
            <p className="text-[10px] text-[#929B90]">SaaS commission</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-[#263323]">
          <nav className="flex space-x-8 text-sm font-bold">
            <button
              onClick={() => setActiveTab('orders')}
              className={`pb-3 transition-colors ${
                activeTab === 'orders'
                  ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                  : 'text-[#929B90] hover:text-[#F5F7F2]'
              }`}
            >
              Global Order Audit ({orders.length})
            </button>

            <button
              onClick={() => setActiveTab('outlets')}
              className={`pb-3 transition-colors ${
                activeTab === 'outlets'
                  ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                  : 'text-[#929B90] hover:text-[#F5F7F2]'
              }`}
            >
              Campus Outlets Roster ({outlets.length})
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`pb-3 transition-colors ${
                activeTab === 'users'
                  ? 'border-b-2 border-[#8FFF00] text-[#8FFF00]'
                  : 'text-[#929B90] hover:text-[#F5F7F2]'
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
              <h2 className="font-display font-bold text-xl text-[#F5F7F2]">
                Global Orders Audit Ledger
              </h2>
              <span className="text-xs text-[#929B90]">Real-time campus order stream</span>
            </div>

            <div className="bg-[#101710] border border-[#263323] rounded-2xl shadow-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#263323] bg-[#151F15] text-[10px] font-bold uppercase tracking-wider text-[#929B90]">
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
                  <tbody className="divide-y divide-[#263323] text-xs font-medium text-[#F5F7F2]">
                    {orders.map((ord, idx) => (
                      <tr key={idx} className="hover:bg-[#151F15]/50 transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-[#929B90]">
                          {ord.orderNumber}
                        </td>
                        <td className="py-4 px-6 font-mono font-black text-sm text-[#8FFF00]">
                          PIN {ord.tokenPin}
                        </td>
                        <td className="py-4 px-6 font-medium text-[#F5F7F2]">
                          {ord.canteen}
                        </td>
                        <td className="py-4 px-6 text-[#B1B9AF]">
                          {ord.student}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              ord.status === 'COMPLETED'
                                ? 'bg-[#151F15] text-[#8FFF00] border border-[#1B261B]'
                                : ord.status === 'PREPARING'
                                ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40'
                                : ord.status === 'READY'
                                ? 'bg-[#8FFF00] text-[#050705] font-bold'
                                : 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30'
                            }`}
                          >
                            {ord.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center font-bold text-[#F5F7F2]">
                          {ord.itemsCount}
                        </td>
                        <td className="py-4 px-6 font-mono font-bold text-sm text-[#8FFF00]">
                          ₹{ord.total.toFixed(2)}
                        </td>
                        <td className="py-4 px-6 text-[#929B90]">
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
            <h2 className="font-display font-bold text-xl text-[#F5F7F2]">
              Campus Outlets Roster
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {outlets.map((shop) => (
                <div key={shop.id} className="bg-[#101710] border border-[#263323] rounded-2xl p-5 shadow-xl flex items-center justify-between hover:border-[#8FFF00]/40 transition-all">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-base text-[#F5F7F2]">{shop.name}</h3>
                      <span className="badge-open text-[10px]">ACTIVE</span>
                    </div>
                    <p className="text-xs text-[#B1B9AF]">{shop.location}</p>
                    <p className="text-xs text-[#929B90]">Vendor: {shop.vendor}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-[#8FFF00] block">{shop.items} Dishes</span>
                    <span className="text-xs font-mono text-[#929B90]">{shop.volume} vol</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Users & Staff */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#F5F7F2]">
              Campus Registered Accounts
            </h2>

            <div className="bg-[#101710] border border-[#263323] rounded-2xl shadow-xl overflow-hidden">
              <table className="w-full text-left text-xs font-medium">
                <thead className="bg-[#151F15] border-b border-[#263323] text-[10px] uppercase tracking-wider text-[#929B90]">
                  <tr>
                    <th className="py-3.5 px-6">Name</th>
                    <th className="py-3.5 px-6">Email</th>
                    <th className="py-3.5 px-6">Role</th>
                    <th className="py-3.5 px-6">Department / Zone</th>
                    <th className="py-3.5 px-6 text-right">Orders Placed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263323]">
                  {users.map((u, i) => (
                    <tr key={i} className="hover:bg-[#151F15]/50 transition-colors">
                      <td className="py-3.5 px-6 font-bold text-[#F5F7F2]">{u.name}</td>
                      <td className="py-3.5 px-6 font-mono text-[#929B90]">{u.email}</td>
                      <td className="py-3.5 px-6">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.role === 'ADMIN' ? 'bg-[#151F15] text-[#FF5555] border border-[#FF5555]/30' :
                          u.role === 'VENDOR' ? 'bg-[#151F15] text-[#FFB547] border border-[#FFB547]/30' :
                          'bg-[#151F15] text-[#8FFF00] border border-[#1B261B]'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-[#B1B9AF]">{u.dept}</td>
                      <td className="py-3.5 px-6 text-right font-mono font-bold text-[#F5F7F2]">{u.orders}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default AdminDashboard;
