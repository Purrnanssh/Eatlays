import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';

// Student Pages
import ShopList from './pages/student/ShopList';
import ShopDetails from './pages/student/ShopDetails';
import Cart from './pages/student/Cart';
import Checkout from './pages/student/Checkout';
import OrderStatus from './pages/student/OrderStatus';
import Orders from './pages/student/Orders';

// Vendor Pages
import VendorDashboard from './pages/vendor/VendorDashboard';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';
import FinancialDashboardPage from './pages/admin/FinancialDashboardPage';

// Legal & Privacy Pages
import PrivacyPolicy from './pages/legal/PrivacyPolicy';
import TermsOfService from './pages/legal/TermsOfService';
import RefundPolicy from './pages/legal/RefundPolicy';
import CookiePolicy from './pages/legal/CookiePolicy';

// Minute Man Delivery Partner Pages
import PartnerApply from './pages/minuteman/partner/PartnerApply';
import PartnerApplicationStatus from './pages/minuteman/partner/PartnerApplicationStatus';
import PartnerProfile from './pages/minuteman/partner/PartnerProfile';
import PartnerDashboard from './pages/minuteman/partner/PartnerDashboard';

// Minute Man Student Pages
import MinuteManHome from './pages/minuteman/MinuteManHome';
import MinuteManCart from './pages/minuteman/MinuteManCart';
import MinuteManCheckout from './pages/minuteman/MinuteManCheckout';
import MinuteManOrderStatus from './pages/minuteman/MinuteManOrderStatus';
import MinuteManOrders from './pages/minuteman/MinuteManOrders';

// Protect routes using verified session user only (no client-side localStorage role bypass)
const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="p-12 flex justify-center items-center min-h-[50vh] bg-[#050705]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" />;

  if (role) {
    const allowedRoles = Array.isArray(role) ? role : [role];
    if (!allowedRoles.includes(user.role)) {
      return <Navigate to="/" />;
    }
  }
  return children;
};

function App() {
  return (
    <Router>
      <Toaster 
        position="top-center" 
        toastOptions={{
          style: {
            background: '#101710',
            color: '#F5F7F2',
            border: '1px solid #8FFF00',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.8), 0 0 18px rgba(143, 255, 0, 0.25)',
            fontWeight: 600,
            borderRadius: '14px',
            fontSize: '13px',
          },
          success: {
            iconTheme: {
              primary: '#8FFF00',
              secondary: '#050705',
            },
          },
          error: {
            iconTheme: {
              primary: '#FF5555',
              secondary: '#050705',
            },
          }
        }}
      />
      <div className="flex flex-col min-h-screen bg-[#050705] text-[#F5F7F2]">
        <Navbar />
        <main className="flex-grow w-full">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
            
            {/* Student/Teacher/Visitor Routes */}
            <Route path="/student/shops" element={<ShopList />} />
            <Route path="/student/shop/:shopId" element={<ShopDetails />} />
            <Route path="/student/cart" element={<Cart />} />
            <Route path="/student/checkout" element={<Checkout />} />
            <Route path="/student/order/:orderId" element={<OrderStatus />} />
            <Route path="/student/orders" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER', 'ADMIN', 'MASTER_ADMIN']}><Orders /></PrivateRoute>} />
            
            {/* Vendor Routes */}
            <Route path="/vendor" element={<PrivateRoute role={['VENDOR']}><VendorDashboard /></PrivateRoute>} />
            <Route path="/vendor/dashboard" element={<PrivateRoute role={['VENDOR']}><VendorDashboard /></PrivateRoute>} />
            
            {/* Campus Admin & Unified Master Admin Console */}
            <Route path="/admin" element={<PrivateRoute role={['ADMIN', 'MASTER_ADMIN']}><AdminDashboard /></PrivateRoute>} />
            <Route path="/admin/console" element={<PrivateRoute role={['ADMIN', 'MASTER_ADMIN']}><AdminDashboard /></PrivateRoute>} />
            {/* Master Admin Financial Operations Console */}
            <Route path="/admin/financial" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />
            <Route path="/admin/minuteman/financial" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />
            <Route path="/admin/collections" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />
            <Route path="/admin/payments" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />
            <Route path="/admin/refunds" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />
            <Route path="/admin/earnings" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />
            <Route path="/admin/settlements" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />
            <Route path="/admin/reconciliation" element={<PrivateRoute role={['MASTER_ADMIN']}><FinancialDashboardPage /></PrivateRoute>} />

            {/* Minute Man Partner Routes */}
            <Route path="/minuteman/partner/apply" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER']}><PartnerApply /></PrivateRoute>} />
            <Route path="/minuteman/partner/application-status" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER']}><PartnerApplicationStatus /></PrivateRoute>} />
            <Route path="/minuteman/partner/profile" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER']}><PartnerProfile /></PrivateRoute>} />
            <Route path="/minuteman/partner/dashboard" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER']}><PartnerDashboard /></PrivateRoute>} />

            {/* Minute Man Student Routes */}
            <Route path="/minuteman" element={<MinuteManHome />} />
            <Route path="/minuteman/cart" element={<MinuteManCart />} />
            <Route path="/minuteman/checkout" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER', 'ADMIN', 'MASTER_ADMIN']}><MinuteManCheckout /></PrivateRoute>} />
            <Route path="/minuteman/order/:orderId" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER', 'ADMIN', 'MASTER_ADMIN']}><MinuteManOrderStatus /></PrivateRoute>} />
            <Route path="/minuteman/orders" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER', 'ADMIN', 'MASTER_ADMIN']}><MinuteManOrders /></PrivateRoute>} />

            {/* Legal & Privacy Routes */}
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />

            {/* Catch All */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
