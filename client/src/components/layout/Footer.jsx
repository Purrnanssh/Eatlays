import { Link, useLocation } from 'react-router-dom';
import BrandMark from '../common/BrandMark';

const LINKS = [
  { to: '/student/shops', label: 'Kitchens' },
  { to: '/minuteman', label: 'Minute Man' },
  { to: '/minuteman/partner/apply', label: 'Deliver with us' },
];

const LEGAL = [
  { to: '/privacy-policy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/refund-policy', label: 'Refunds' },
  { to: '/cookie-policy', label: 'Cookies' },
];

const linkClass = 'rounded-md transition-colors hover:text-[#222222] focus-ring';

const Footer = () => {
  const { pathname } = useLocation();
  const isStaffArea = pathname.startsWith('/admin') || pathname.startsWith('/vendor');
  const year = new Date().getFullYear();

  return (
    <footer className="w-full mt-auto border-t border-[#F0F0F0] bg-white text-[14px] text-[#6A6A6A]">
      <div className={isStaffArea ? 'max-w-[1200px] mx-auto px-5 sm:px-8' : 'container-wide'}>
        {!isStaffArea && (
          <div className="pt-12 pb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <Link to="/" aria-label="EatLays home" className="group inline-flex self-start rounded-lg focus-ring">
              <BrandMark size="sm" />
            </Link>
            <nav aria-label="Explore" className="flex flex-wrap gap-x-7 gap-y-2 font-medium text-[#484848]">
              {LINKS.map((link) => (
                <Link key={link.label} to={link.to} className={linkClass}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}

        <div className={`flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 text-[13px] ${isStaffArea ? 'py-6' : 'pb-10'}`}>
          <p>© {year} EatLays</p>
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
