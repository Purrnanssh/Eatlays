import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { ShoppingCart, LogOut, User as UserIcon, Menu } from 'lucide-react';
import { useState } from 'react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isHome = location.pathname === '/';

  return (
    <nav className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold text-primary flex items-center">
          <span><span className="text-food-accent">Eazy</span>Eats</span>
        </Link>
        
        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-6">
          {!user ? (
            <>
              <Link to="/" className="text-text-secondary hover:text-primary font-bold transition-colors">Home</Link>
              {isHome && <a href="#how-it-works" className="text-text-secondary hover:text-primary font-bold transition-colors">How It Works</a>}
              {isHome && <a href="#explore" className="text-text-secondary hover:text-primary font-bold transition-colors">Food Courts</a>}
              <Link to="/login" className="text-text-secondary hover:text-primary font-bold transition-colors ml-4">Login</Link>
              <Link to="/register" className="btn-primary py-2 px-5 text-sm rounded-full shadow-md hover:-translate-y-0.5 transition-transform">Get Started</Link>
            </>
          ) : (
            <>
              <Link to="/" className="text-text-secondary hover:text-primary font-bold transition-colors">Home</Link>
              
              {user.role === 'VENDOR' ? (
                <Link to="/vendor/dashboard" className="text-text-secondary hover:text-primary font-bold transition-colors">Vendor Dashboard</Link>
              ) : (
                <>
                  <Link to="/student/shops" className="text-text-secondary hover:text-primary font-bold transition-colors">Food Courts</Link>
                  <Link to="/student/orders" className="text-text-secondary hover:text-primary font-bold transition-colors">Orders</Link>
                </>
              )}

              <Link to="/profile" className="text-text-secondary hover:text-primary font-bold transition-colors">Profile</Link>
              
              <div className="flex items-center gap-4 ml-4 pl-4 border-l border-gray-200">
                {user.role !== 'VENDOR' && (
                  <Link to="/student/cart" className="relative p-2 text-gray-600 hover:text-primary transition bg-gray-50 rounded-full hover:bg-blue-50">
                    <ShoppingCart className="w-5 h-5" />
                    {cartCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-food-accent text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                )}

                <div className="flex items-center gap-2 group">
                  <Link to="/profile" className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-primary overflow-hidden border-2 border-transparent hover:border-primary transition-all">
                    {user.profileImage ? (
                      <img src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${user.profileImage}`} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <UserIcon className="w-4 h-4" />
                    )}
                  </Link>
                </div>
                
                <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50" title="Logout">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center gap-4">
          {user && (
            <Link to="/student/cart" className="relative p-2 text-gray-600">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-food-accent text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-gray-600">
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Mobile Nav Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 py-4 px-4 shadow-lg absolute w-full left-0">
          <div className="flex flex-col gap-4">
            {!user ? (
              <>
                <Link to="/" onClick={() => setMobileMenuOpen(false)} className="font-bold text-gray-700">Home</Link>
                {isHome && <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="font-bold text-gray-700">How It Works</a>}
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="font-bold text-gray-700">Login</Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn-primary text-center py-2 rounded-full">Get Started</Link>
              </>
            ) : (
              <>
                <Link to="/student/shops" onClick={() => setMobileMenuOpen(false)} className="font-bold text-gray-700">Food Courts</Link>
                <Link to="/student/orders" onClick={() => setMobileMenuOpen(false)} className="font-bold text-gray-700">Orders</Link>
                <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="font-bold text-gray-700">Profile</Link>
                <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="text-left font-bold text-red-500">Logout</button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
