import { Link, useLocation } from 'react-router-dom';
import BrandMark from '../common/BrandMark';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useMinuteManCart } from '../../context/MinuteManCartContext';

const LEGAL = [
  { to: '/privacy-policy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/refund-policy', label: 'Refunds' },
  { to: '/cookie-policy', label: 'Cookies' },
];

const linkClass =
  'inline-flex items-center min-h-[40px] py-1.5 rounded-md transition-colors hover:text-[#222222] focus-ring';

const Footer = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { cartCount } = useCart();
  const { cartCount: mmCount } = useMinuteManCart();
  const isPartnerPortal = pathname === '/admin' || pathname === '/admin/partner';
  const isStaffArea = !isPartnerPortal && (pathname.startsWith('/admin') || pathname.startsWith('/vendor'));
  const isAdmin = ['ADMIN', 'MASTER_ADMIN'].includes(user?.role);
  const year = new Date().getFullYear();

  const links = [
    { to: '/student/shops', label: 'Kitchens' },
    { to: '/minuteman', label: 'Minute Man' },
    { to: isAdmin ? '/admin' : '/login?role=admin', label: 'Become a partner' },
    { to: '/minuteman/partner/apply', label: 'Deliver with us' },
  ];

  const hasMinuteManBar = pathname === '/minuteman' && mmCount > 0;
  const hasKitchenBar = pathname.startsWith('/student/shop') && cartCount > 0;
  const floatingBarPad = hasMinuteManBar ? 'pb-24 sm:pb-28' : hasKitchenBar ? 'pb-24 lg:pb-0' : '';

  return (
    <footer className={`w-full mt-auto border-t border-[#F0F0F0] bg-white text-[14px] text-[#6A6A6A] ${floatingBarPad}`}>
      <div className={isStaffArea ? 'max-w-[1200px] mx-auto px-4 sm:px-8' : 'container-wide'}>
        {!isStaffArea && (
          <div className="pt-8 sm:pt-12 pb-5 sm:pb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <Link to="/" aria-label="EatLays home" className="group inline-flex items-center min-h-[44px] self-start rounded-lg focus-ring">
              <BrandMark size="sm" />
            </Link>
            <nav aria-label="Explore" className="flex flex-wrap gap-x-6 sm:gap-x-7 gap-y-1 font-medium text-[#484848]">
              {links.map((link) => (
                <Link key={link.label} to={link.to} className={linkClass}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}

        <div className={`flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 text-[13px] ${isStaffArea ? 'py-6' : 'pb-8 sm:pb-10'}`}>
          <p className="py-1.5">© {year} EatLays</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-1">
            {LEGAL.map((link) => (
              <Link key={link.label} to={link.to} className={linkClass}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
