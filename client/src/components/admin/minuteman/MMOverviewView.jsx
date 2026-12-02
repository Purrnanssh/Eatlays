import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Zap, 
  ShoppingBag, 
  Clock, 
  Truck, 
  CheckCircle2, 
  XCircle, 
  IndianRupee, 
  Boxes, 
  AlertTriangle, 
  Users, 
  UserCheck, 
  Wallet, 
  AlertCircle,
  RotateCw
} from 'lucide-react';
import toast from 'react-hot-toast';

const MMOverviewView = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/admin/overview');
      setMetrics(data);
    } catch (err) {
      toast.error('Failed to load Minute Man overview metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) {
    return (
      <div className="p-12 flex justify-center items-center text-[#8FFF00]">
        <RotateCw className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  const kpis = [
    { label: 'Total Orders', value: metrics?.totalOrders || 0, icon: ShoppingBag, color: 'text-[#F5F7F2]' },
    { label: "Today's Orders", value: metrics?.todaysOrders || 0, icon: Clock, color: 'text-[#8FFF00]' },
    { label: 'Pending Placement', value: metrics?.pendingOrders || 0, icon: Clock, color: 'text-[#FFB547]' },
    { label: 'Active Deliveries', value: metrics?.activeDeliveries || 0, icon: Truck, color: 'text-[#8FFF00]' },
    { label: 'Completed Deliveries', value: metrics?.completedDeliveries || 0, icon: CheckCircle2, color: 'text-[#8FFF00]' },
    { label: 'Cancelled Orders', value: metrics?.cancelledOrders || 0, icon: XCircle, color: 'text-[#FF5555]' },
    { label: 'Total Sales (GMV)', value: `₹${(metrics?.totalSales || 0).toLocaleString()}`, icon: IndianRupee, color: 'text-[#8FFF00]' },
    { label: 'Inventory Value', value: `₹${(metrics?.inventoryValue || 0).toLocaleString()}`, icon: Boxes, color: 'text-[#F5F7F2]' },
    { label: 'Low-Stock Alerts', value: metrics?.lowStockCount || 0, icon: AlertTriangle, color: 'text-[#FF5555]' },
    { label: 'Active Partners (Online)', value: metrics?.activePartners || 0, icon: Users, color: 'text-[#8FFF00]' },
    { label: 'Pending Applications', value: metrics?.pendingPartnerApplications || 0, icon: UserCheck, color: 'text-[#FFB547]' },
    { label: 'Pending Payouts', value: `₹${(metrics?.pendingPayoutAmount || 0).toLocaleString()} (${metrics?.pendingPayoutCount || 0})`, icon: Wallet, color: 'text-[#FFB547]' },
    { label: 'Overdue Post-Delivery', value: `₹${(metrics?.overduePaymentAmount || 0).toLocaleString()} (${metrics?.overduePaymentCount || 0})`, icon: AlertCircle, color: 'text-[#FF5555]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#263323]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
            <Zap className="w-6 h-6 text-[#8FFF00] fill-[#8FFF00]" /> Minute Man Overview & Live Pulse
          </h2>
          <p className="text-xs text-[#B1B9AF]">
            Real-time hostel deliveries, inventory valuations, allocation queues, and financials
          </p>
        </div>
        <button
          onClick={fetchOverview}
          className="btn-secondary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2"
        >
          <RotateCw className="w-4 h-4 text-[#8FFF00]" /> Refresh Pulse
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="bg-[#101710] border border-[#263323] rounded-2xl p-5 shadow-lg space-y-2 hover:border-[#8FFF00]/40 transition">
              <div className="flex items-center justify-between text-[#929B90]">
                <span className="text-[10px] font-bold uppercase tracking-wider">{kpi.label}</span>
                <Icon className="w-4 h-4 text-[#8FFF00]" />
              </div>
              <p className={`font-display font-black text-2xl ${kpi.color}`}>
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MMOverviewView;
