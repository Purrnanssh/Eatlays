import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, UserRound } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useMinuteManCart } from '../../context/MinuteManCartContext';
import BrandMark from '../common/BrandMark';
import ServiceSwitch from '../search/ServiceSwitch';
import { resolveApiBaseUrl } from '../../config/apiConfig';

const API_URL = resolveApiBaseUrl();
const ADMIN_ROLES = ['ADMIN', 'MASTER_ADMIN'];

const getAvatarUrl = (img) => {
  if (!img) return null;
  if (/^(https?:|data:)/.test(img)) return img;
  return `${API_URL}${img.startsWith('/') ? '' : '/'}${img}`;
};

/* ───────────────────────────── Account menu ───────────────────────────── */

const MenuItem = ({ to, onClick, strong = false, children }) => {
  const cls = `flex items-center w-full text-left px-4 min-h-[44px] py-2.5 text-[14.5px] text-[#222222] hover:bg-[#F7F7F7] active:bg-[#F0F0F0] transition-colors ${
    strong ? 'font-semibold' : 'font-normal'
  }`;
  return to ? (
    <Link to={to} className={cls} role="menuitem">
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} role="menuitem">
      {children}
    </button>
  );
};

const Divider = () => <div className="my-2 h-px bg-[#EBEBEB]" role="separator" />;

const AccountMenu = ({ user, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const isAdmin = ADMIN_ROLES.includes(user?.role);
  const isVendor = user?.role === 'VENDOR';
  const isStudentFacing = user && !isAdmin && !isVendor;
  const avatar = getAvatarUrl(user?.profileImage);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={user ? 'Account menu' : 'Log in or sign up'}
        className={`flex items-center justify-center w-11 h-11 rounded-full overflow-hidden bg-[#F3F3F3] transition-shadow duration-200 focus-ring ${
          open ? 'ring-2 ring-[#222222] ring-offset-2' : 'hover:ring-2 hover:ring-[#EBEBEB] hover:ring-offset-1'
        }`}
      >
        {user ? (
          avatar ? (
            <img
              src={avatar}
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <span className="w-full h-full bg-[#222222] text-white flex items-center justify-center text-[15px] font-semibold">
              {(user.name || 'U').charAt(0).toUpperCase()}
            </span>
          )
        ) : (
          <span className="w-full h-full bg-[#F3F3F3] text-[#222222] flex items-center justify-center">
            <UserRound className="w-[19px] h-[19px]" strokeWidth={2} />
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+10px)] w-[248px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-menu border border-[#EBEBEB]/60 py-2 z-[60] animate-rise-in origin-top-right"
        >
          {!user && (
            <>
              <MenuItem to="/register" strong>
                Sign up
              </MenuItem>
              <MenuItem to="/login">Log in</MenuItem>
              <Divider />
              <MenuItem to="/login?role=admin">Become an EatLays partner</MenuItem>
              <MenuItem to="/minuteman/partner/apply">Deliver with Minute Man</MenuItem>
            </>
          )}

          {user && (
            <>
              <div className="px-4 pt-1.5 pb-2.5">
                <p className="text-[14px] font-semibold text-[#222222] truncate">{user.name || 'Your account'}</p>
                {user.email && <p className="text-[12.5px] text-[#6A6A6A] truncate">{user.email}</p>}
              </div>
              <Divider />

              {isStudentFacing && (
                <>
                  <MenuItem to="/student/order-status" strong>
                    Live order status
                  </MenuItem>
                  <MenuItem to="/student/orders" strong>
                    Kitchen orders
                  </MenuItem>
                  <MenuItem to="/minuteman/orders">
                    Minute Man orders
                  </MenuItem>
                  <MenuItem to="/student/cart">Pre-order tray</MenuItem>
                  <Divider />
                  <MenuItem to="/minuteman/partner/dashboard">Partner hub</MenuItem>
                </>
              )}

              {isVendor && (
                <MenuItem to="/vendor/dashboard" strong>
                  Kitchen dashboard
                </MenuItem>
              )}

              {isAdmin && (
                <>
                  <MenuItem to="/admin" strong>
                    Become a partner portal
                  </MenuItem>
                  <MenuItem to="/admin/console">
                    Operations console
                  </MenuItem>
                  {user.role === 'MASTER_ADMIN' && <MenuItem to="/admin/financial">Financial operations</MenuItem>}
                </>
              )}

              <MenuItem to="/profile">Profile & privacy</MenuItem>
              <Divider />
              <MenuItem onClick={onLogout}>Log out</MenuItem>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/* ───────────────────────────── Navbar ───────────────────────────── */

/**
 * Which service the current page belongs to. The homepage is the hub for both,
 * so it belongs to neither and the switch shows no selection there.
 */
const resolveService = (pathname) => {
  if (pathname.startsWith('/minuteman/partner')) return null;
  if (pathname.startsWith('/minuteman')) return 'minuteman';
  if (
    pathname.startsWith('/student/shop') ||
    pathname.startsWith('/student/cart') ||
    pathname.startsWith('/student/checkout') ||
    pathname.startsWith('/student/order')
  ) {
    return 'kitchens';
  }
  return null;
};

const isTypingTarget = (el) =>
  el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartCount, cartTotal } = useCart();
  const { cartCount: mmCount, cartSubtotal: mmSubtotal } = useMinuteManCart();
  const navigate = useNavigate();
  const location = useLocation();

  const { pathname } = location;
  const isHome = pathname === '/';
  const service = resolveService(pathname);
  const isStaffArea = pathname.startsWith('/admin') || pathname.startsWith('/vendor');
  const isBrowsePage = isHome || pathname === '/student/shops' || pathname === '/minuteman';
  // These pages carry their own search field.
  const hasPageSearch =
    pathname === '/student/shops' ||
    pathname === '/minuteman' ||
    pathname.startsWith('/student/shop/');
  // Shop detail pages dock a full-bleed sticky bar seamlessly beneath Navbar
  // and render the single subtle bottom hairline themselves.
  const hasDockedSubheader = pathname.startsWith('/student/shop/');
  const [scrolled, setScrolled] = useState(false);
  const [liveOrderStatus, setLiveOrderStatus] = useState('PREPARING');

  useEffect(() => {
    const onStatusChange = (e) => {
      if (typeof e?.detail === 'string' && e.detail) {
        setLiveOrderStatus(e.detail);
      }
    };
    window.addEventListener('eatlays:demo-order-status', onStatusChange);
    return () => window.removeEventListener('eatlays:demo-order-status', onStatusChange);
  }, []);

  const isAdmin = ADMIN_ROLES.includes(user?.role);
  const isVendor = user?.role === 'VENDOR';
  const isStudentFacing = !isAdmin && !isVendor;

  // "/" focuses the page's own search field where one exists.
  useEffect(() => {
    if (isStaffArea || !hasPageSearch) return undefined;
    const onKey = (e) => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTypingTarget(e.target)) {
        e.preventDefault();
        const pageField = document.querySelector('[data-page-search]');
        if (pageField) pageField.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isStaffArea, hasPageSearch]);

  // Hairline under the header only once content scrolls beneath it.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  /* The bag reflects the store you are in */
  const onMinuteMan = service === 'minuteman' && !isHome;
  const bagCount = onMinuteMan ? mmCount : cartCount;
  const bagTotal = onMinuteMan ? mmSubtotal : cartTotal;
  const bagLink = onMinuteMan ? '/minuteman/cart' : '/student/cart';
  const bagLabel = onMinuteMan ? 'Minute Man bag' : 'Pre-order tray';

  const iconButton =
    'relative inline-flex items-center justify-center w-11 h-11 rounded-full text-[#222222] hover:bg-[#F3F3F3] transition-colors focus-ring';

  return (
    <>
      <header className={`sticky top-0 inset-x-0 z-50 bg-white border-b transition-colors duration-200 ${
          scrolled && !hasDockedSubheader ? 'border-[#EBEBEB]' : 'border-white'
        }`}>
        <div className="container-wide">
          <div className="flex items-center justify-between gap-3 h-[60px] md:h-[76px]">
            <div className="flex items-center md:flex-1 md:basis-0 min-w-0">
              <Link to="/" aria-label="EatLays home" className="group inline-flex items-center min-h-[44px] rounded-lg focus-ring py-1.5">
                <BrandMark size="md" />
              </Link>
            </div>

            {!isStaffArea && (
              <div className="hidden md:flex justify-center">
                <ServiceSwitch active={service} />
              </div>
            )}

            <div className="flex items-center justify-end gap-1.5 md:flex-1 md:basis-0">
              {user && isStudentFacing && (
                <Link
                  to="/student/order-status"
                  aria-label={`Order status: ${liveOrderStatus}`}
                  className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors focus-ring ${
                    pathname === '/student/order-status'
                      ? 'bg-[#222222] text-white'
                      : 'bg-[#F3F3F3] text-[#222222] hover:bg-[#EAEAEA]'
                  }`}
                >
                  {liveOrderStatus !== 'COMPLETED' && (
                    <span
                      aria-hidden="true"
                      className={`h-[7px] w-[7px] rounded-full shrink-0 ${
                        liveOrderStatus === 'READY'
                          ? pathname === '/student/order-status'
                            ? 'bg-[#4ADE80]'
                            : 'bg-[#16A34A]'
                          : 'bg-[#E23744]'
                      }`}
                    />
                  )}
                  <span>
                    {liveOrderStatus === 'READY'
                      ? 'Ready'
                      : liveOrderStatus === 'COMPLETED'
                      ? 'Collected'
                      : liveOrderStatus === 'PENDING'
                      ? 'Placed'
                      : liveOrderStatus === 'ACCEPTED'
                      ? 'Accepted'
                      : 'Preparing'}
                  </span>
                </Link>
              )}

              {user && isAdmin && (
                <Link
                  to="/admin"
                  className={`inline-flex items-center h-10 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors focus-ring ${
                    pathname === '/admin' || pathname === '/admin/partner'
                      ? 'bg-[#222222] text-white'
                      : 'bg-[#F7F7F7] text-[#222222] border border-[#EBEBEB] hover:bg-[#EBEBEB]'
                  }`}
                >
                  Partner portal
                </Link>
              )}

              {isStudentFacing && (
                <Link
                  key={onMinuteMan ? 'mm-bag' : 'kitchen-bag'}
                  to={bagLink}
                  aria-label={bagCount > 0 ? `${bagLabel}: ${bagCount} items` : bagLabel}
                  title={bagLabel}
                  className={
                    bagCount > 0
                      ? 'relative inline-flex items-center justify-center h-11 w-11 md:w-auto md:gap-2 md:px-4 rounded-full bg-[#222222] hover:bg-black text-white transition-colors focus-ring'
                      : iconButton
                  }
                >
                  <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={2} />
                  {bagCount > 0 && (
                    <>
                      <span className="hidden md:inline text-[13.5px] font-semibold tabular-nums whitespace-nowrap">
                        {bagCount} · ₹{bagTotal}
                      </span>
                      <span className="md:hidden absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E23744] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                        {bagCount}
                      </span>
                    </>
                  )}
                </Link>
              )}

              <span className="w-1" aria-hidden="true" />
              <AccountMenu user={user} onLogout={handleLogout} />
            </div>
          </div>

          {!isStaffArea && isBrowsePage && (
            <div className="md:hidden pb-2.5">
              <ServiceSwitch active={service} block />
            </div>
          )}
        </div>
      </header>
    </>
  );
};

export default Navbar;
