import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/layout/Navbar';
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
// Protect routes for logged in users
const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) {
    // Note: If they have access to multiple roles, you'd check array. 
    // Here we strictly check if role matches.
    // If we want STUDENT, TEACHER, VISITOR to all access student pages, we need to adapt this.
    // Wait, the requirements said STUDENT, TEACHER, VISITOR should all access food ordering.
    // Let's modify the PrivateRoute to accept an array of roles or a single role.
    if (Array.isArray(role)) {
      if (!role.includes(user.role)) return <Navigate to="/" />;
    } else {
      if (user.role !== role) return <Navigate to="/" />;
    }
  }
  return children;
};

function App() {
  return (
    <Router>
      <Toaster position="top-center" />
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow container mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
            
            {/* Student/Teacher/Visitor Routes */}
            <Route path="/student/shops" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR']}><ShopList /></PrivateRoute>} />
            <Route path="/student/shop/:shopId" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR']}><ShopDetails /></PrivateRoute>} />
            <Route path="/student/cart" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR']}><Cart /></PrivateRoute>} />
            <Route path="/student/checkout" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR']}><Checkout /></PrivateRoute>} />
            <Route path="/student/order/:orderId" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR']}><OrderStatus /></PrivateRoute>} />
            <Route path="/student/orders" element={<PrivateRoute role={['STUDENT', 'TEACHER', 'VISITOR']}><Orders /></PrivateRoute>} />
            
            {/* Vendor Routes */}
            <Route path="/vendor/dashboard" element={<PrivateRoute role={['VENDOR']}><VendorDashboard /></PrivateRoute>} />
            
            {/* Catch All */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
