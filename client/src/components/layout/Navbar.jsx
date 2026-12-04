import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { ShoppingBag, LogOut, UtensilsCrossed, Menu, X, Shield, ChefHat } from 'lucide-react';
import { useState } from 'react';
import { resolveApiBaseUrl } from '../../config/apiConfig';

const API_URL = resolveApiBaseUrl();

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getAvatarUrl = (img) => {
    if (!img) return null;
    if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:')) return img;
    return `${API_URL}${img.startsWith('/') ? '' : '/'}${img}`;
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isHome = location.pathname === '/';
  const isAdminPage = location.pathname.startsWith('/admin');
  const isVendorPage = location.pathname.startsWith('/vendor');

  return (
    <header className="sticky top-0 z-50 bg-[#050705]/95 backdrop-blur-md border-b border-[#263323] text-[#F5F7F2] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-[#101710] border border-[#263323] flex items-center justify-center text-[#8FFF00] shadow-[0_0_15px_rgba(143,255,0,0.18)] group-hover:border-[#8FFF00] group-hover:shadow-[0_0_20px_rgba(143,255,0,0.3)] group-hover:scale-105 transition-all">
            <UtensilsCrossed className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-black text-2xl tracking-tight text-[#F5F7F2] group-hover:text-[#8FFF00] transition-colors">
                Eat<span className="text-[#8FFF00]">Lays</span>
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#A3FF12] animate-pulse"></span>
            </div>
            <span className="text-[9px] font-bold tracking-[0.2em] text-[#929B90] uppercase leading-none">
              Order Smart • Skip The Queue
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#B1B9AF]">
          <Link 
            to="/minuteman" 
            className="hover:text-[#8FFF00] transition-colors py-1 flex items-center gap-1.5 font-bold text-[#F5F7F2]"
          >
            <span className="w-2 h-2 rounded-full bg-[#8FFF00] animate-pulse"></span>
            Minute Man
          </Link>

          <Link 
            to="/student/shops" 
            className="hover:text-[#8FFF00] transition-colors py-1 flex items-center gap-1.5"
          >
            Campus Canteens
          </Link>

          {isHome ? (
            <a 
              href="#how-it-works" 
              className="hover:text-[#8FFF00] transition-colors py-1"
            >
              How It Works
            </a>
          ) : (
            <Link 
              to="/#how-it-works" 
              className="hover:text-[#8FFF00] transition-colors py-1"
            >
              How It Works
            </Link>
          )}

          {isHome ? (
            <a 
              href="#about-us" 
              className="hover:text-[#8FFF00] transition-colors py-1"
            >
              About Us
            </a>
          ) : (
            <Link 
              to="/#about-us" 
              className="hover:text-[#8FFF00] transition-colors py-1"
            >
              About Us
            </Link>
          )}

          {['ADMIN', 'MASTER_ADMIN'].includes(user?.role) && (
            <Link 
              to="/admin" 
              className={`hover:text-[#8FFF00] transition-colors py-1 flex items-center gap-1.5 ${
                isAdminPage ? 'text-[#8FFF00] font-bold' : ''
              }`}
            >
              <Shield className="w-4 h-4 text-[#8FFF00]" />
              Admin Console
            </Link>
          )}

          {user?.role === 'MASTER_ADMIN' && (
            <Link
              to="/admin/financial"
              className={`hover:text-[#A7D129] transition-colors py-1 flex items-center gap-1.5 ${
                location.pathname.startsWith('/admin/financial') || location.pathname.startsWith('/admin/collections') || location.pathname.startsWith('/admin/payments') || location.pathname.startsWith('/admin/refunds') || location.pathname.startsWith('/admin/earnings') || location.pathname.startsWith('/admin/settlements') || location.pathname.startsWith('/admin/reconciliation')
                  ? 'text-[#A7D129] font-bold'
                  : ''
              }`}
            >
              Financial Ops
            </Link>
          )}

          {user?.role === 'VENDOR' && (
            <Link 
              to="/vendor/dashboard" 
              className={`hover:text-[#8FFF00] transition-colors py-1 flex items-center gap-1.5 ${
                isVendorPage ? 'text-[#8FFF00] font-bold' : ''
              }`}
            >
              <ChefHat className="w-4 h-4 text-[#8FFF00]" />
              Kitchen Dashboard
            </Link>
          )}

          {user && user.role !== 'VENDOR' && !['ADMIN', 'MASTER_ADMIN'].includes(user.role) && (
            <>
              <Link 
                to="/student/orders" 
                className="hover:text-[#8FFF00] transition-colors py-1"
              >
                My Orders
              </Link>
              <Link 
                to="/minuteman/partner/dashboard" 
                className="hover:text-[#8FFF00] transition-colors py-1"
              >
                Partner Dashboard
              </Link>
            </>
          )}
        </nav>

        {/* Right CTA / User Area */}
        <div className="hidden md:flex items-center gap-4">
          {/* Cart Icon */}
          {user?.role !== 'VENDOR' && !['ADMIN', 'MASTER_ADMIN'].includes(user?.role) && (
            <Link
              to="/student/cart"
              className="relative p-2.5 rounded-xl bg-[#101710] hover:bg-[#151F15] text-[#F5F7F2] transition border border-[#263323] hover:border-[#8FFF00]/40"
              title="Pre-Order Cart"
            >
              <ShoppingBag className="w-5 h-5 text-[#B1B9AF] hover:text-[#8FFF00] transition-colors" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#8FFF00] text-[#050705] text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full shadow-[0_0_10px_rgba(143,255,0,0.4)]">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {!user ? (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="text-sm font-bold text-[#B1B9AF] hover:text-[#F5F7F2] transition-colors px-3 py-2"
              >
                Sign In
              </Link>
              <Link
                to="/student/shops"
                className="btn-lime text-sm px-5 py-2.5 rounded-xl font-bold"
              >
                Order Ahead
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/profile"
                className="flex items-center gap-2.5 bg-[#101710] hover:bg-[#151F15] px-3.5 py-2 rounded-xl border border-[#263323] hover:border-[#263323] transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-[#151F15] text-[#8FFF00] border border-[#263323] flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                  {user.profileImage ? (
                    <img 
                      src={getAvatarUrl(user.profileImage)} 
                      alt={user.name} 
                      className="w-full h-full object-cover" 
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <span>{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
                <div className="text-left text-xs">
                  <p className="font-bold text-[#F5F7F2] leading-none line-clamp-1 max-w-[110px]">{user.name}</p>
                  <p className="text-[10px] text-[#8FFF00] font-semibold capitalize mt-0.5">{user.role?.toLowerCase()}</p>
                </div>
              </Link>

              <button
                onClick={handleLogout}
                className="p-2.5 text-[#929B90] hover:text-[#FF5555] hover:bg-[#101710] border border-transparent hover:border-[#263323] rounded-xl transition-all"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Mobile Hamburger */}
        <div className="md:hidden flex items-center gap-3">
          {user?.role !== 'VENDOR' && !['ADMIN', 'MASTER_ADMIN'].includes(user?.role) && (
            <Link
              to="/student/cart"
              className="relative p-2.5 rounded-xl bg-[#101710] border border-[#263323] text-[#F5F7F2]"
            >
              <ShoppingBag className="w-5 h-5 text-[#8FFF00]" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#8FFF00] text-[#050705] text-[10px] font-black w-4 h-4 flex items-center justify-center rounded-full shadow-[0_0_8px_rgba(143,255,0,0.3)]">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2.5 text-[#F5F7F2] bg-[#101710] border border-[#263323] rounded-xl hover:border-[#1B261B] transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-[#8FFF00]" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#101710] border-t border-[#263323] px-5 py-5 space-y-3.5 shadow-2xl">
          <Link
            to="/student/shops"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold py-2 text-[#F5F7F2] hover:text-[#8FFF00] transition-colors"
          >
            Campus Canteens
          </Link>
          <a
            href="#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold py-2 text-[#B1B9AF] hover:text-[#8FFF00] transition-colors"
          >
            How It Works
          </a>
          <a
            href="#about-us"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-semibold py-2 text-[#B1B9AF] hover:text-[#8FFF00] transition-colors"
          >
            About Us
          </a>

          {['ADMIN', 'MASTER_ADMIN'].includes(user?.role) && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold py-2 text-[#8FFF00]"
            >
              Campus Admin Console
            </Link>
          )}

          {user?.role === 'MASTER_ADMIN' && (
            <Link
              to="/admin/financial"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold py-2 text-[#A7D129]"
            >
              Financial Operations Suite
            </Link>
          )}

          {user?.role === 'VENDOR' && (
            <Link
              to="/vendor/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold py-2 text-[#8FFF00]"
            >
              Kitchen Dashboard
            </Link>
          )}

          {user && (
            <Link
              to="/student/orders"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold py-2 text-[#B1B9AF] hover:text-[#8FFF00] transition-colors"
            >
              My Orders
            </Link>
          )}

          <div className="pt-4 border-t border-[#263323] flex flex-col gap-2.5">
            {!user ? (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-secondary w-full text-center py-2.5 text-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/student/shops"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-lime w-full text-center py-2.5 text-sm"
                >
                  Order Ahead
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm font-semibold py-1.5 text-[#F5F7F2]"
                >
                  My Profile ({user.name})
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="text-left text-sm font-bold text-[#FF5555] py-1.5"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
