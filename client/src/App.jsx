import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ScrollToTop from './components/layout/ScrollToTop';
import Home from './pages/Home';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Profile = lazy(() => import('./pages/Profile'));

// Student Pages
const ShopList = lazy(() => import('./pages/student/ShopList'));
const ShopDetails = lazy(() => import('./pages/student/ShopDetails'));
const Cart = lazy(() => import('./pages/student/Cart'));
const Checkout = lazy(() => import('./pages/student/Checkout'));
const OrderStatus = lazy(() => import('./pages/student/OrderStatus'));
const LiveOrderStatus = lazy(() => import('./pages/student/LiveOrderStatus'));
const Orders = lazy(() => import('./pages/student/Orders'));

// Vendor Pages
const VendorDashboard = lazy(() => import('./pages/vendor/VendorDashboard'));

// Admin Pages
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminPartnerPortal = lazy(() => import('./pages/admin/AdminPartnerPortal'));
const FinancialDashboardPage = lazy(() => import('./pages/admin/FinancialDashboardPage'));

// Legal & Privacy Pages
const PrivacyPolicy = lazy(() => import('./pages/legal/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/legal/TermsOfService'));
const RefundPolicy = lazy(() => import('./pages/legal/RefundPolicy'));
const CookiePolicy = lazy(() => import('./pages/legal/CookiePolicy'));

// Minute Man Delivery Partner Pages
const PartnerApply = lazy(() => import('./pages/minuteman/partner/PartnerApply'));
const PartnerApplicationStatus = lazy(() => import('./pages/minuteman/partner/PartnerApplicationStatus'));
const PartnerProfile = lazy(() => import('./pages/minuteman/partner/PartnerProfile'));
const PartnerDashboard = lazy(() => import('./pages/minuteman/partner/PartnerDashboard'));

// Minute Man Student Pages
const MinuteManHome = lazy(() => import('./pages/minuteman/MinuteManHome'));
const MinuteManCart = lazy(() => import('./pages/minuteman/MinuteManCart'));
const MinuteManCheckout = lazy(() => import('./pages/minuteman/MinuteManCheckout'));
const MinuteManOrderStatus = lazy(() => import('./pages/minuteman/MinuteManOrderStatus'));
const MinuteManOrders = lazy(() => import('./pages/minuteman/MinuteManOrders'));

const RouteLoader = () => (
  <div className="p-16 flex justify-center items-center min-h-[60vh] bg-[#FFFFFF]">
    <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]" />
  </div>
);

// Protect routes using verified session user only (no client-side localStorage role bypass)
const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="p-16 flex justify-center items-center min-h-[60vh] bg-[#FFFFFF]">
        <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#EBEBEB] border-t-[#E23744]"></div>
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
      <ScrollToTop />
      <Toaster
        position="top-center"
        containerStyle={{ top: 72, left: 12, right: 12 }}
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#222222',
            border: '1px solid #EBEBEB',
            boxShadow: '0 12px 34px rgba(20, 20, 20, 0.1)',
            fontWeight: 600,
            borderRadius: '16px',
            fontSize: '14px',
            padding: '12px 16px',
            maxWidth: 'calc(100vw - 24px)',
          },
          success: {
            iconTheme: {
              primary: '#E23744',
              secondary: '#FFFFFF',
            },
          },
          error: {
            iconTheme: {
              primary: '#C81E2E',
              secondary: '#FFFFFF',
            },
          },
        }}
      />
      <div className="flex flex-col min-h-screen bg-[#FFFFFF] text-[#222222]">
        <Navbar />
        <main className="flex-grow w-full">
          <Suspense fallback={<RouteLoader />}>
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
            <Route path="/student/order-status" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER', 'ADMIN', 'MASTER_ADMIN']}><LiveOrderStatus /></PrivateRoute>} />
            <Route path="/student/order/:orderId" element={<OrderStatus />} />
            <Route path="/student/orders" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR', 'DELIVERY_PARTNER', 'ADMIN', 'MASTER_ADMIN']}><Orders /></PrivateRoute>} />

            {/* Vendor Routes */}
            <Route path="/vendor" element={<PrivateRoute role={['VENDOR']}><VendorDashboard /></PrivateRoute>} />
            <Route path="/vendor/dashboard" element={<PrivateRoute role={['VENDOR']}><VendorDashboard /></PrivateRoute>} />

            {/* Campus Admin Partner Portal & Operations Console */}
            <Route path="/admin" element={<PrivateRoute role={['ADMIN', 'MASTER_ADMIN']}><AdminPartnerPortal /></PrivateRoute>} />
            <Route path="/admin/partner" element={<PrivateRoute role={['ADMIN', 'MASTER_ADMIN']}><AdminPartnerPortal /></PrivateRoute>} />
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
          </Suspense>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
