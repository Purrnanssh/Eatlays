import { Link, useLocation } from 'react-router-dom';
import {
  Shield, FileText, RefreshCw, Cookie, ArrowLeft,
  Calendar, ChevronRight,
} from 'lucide-react';
import InfoNotice from './InfoNotice';

const LegalLayout = ({
  title,
  subtitle,
  lastUpdated = 'November 2026',
  version = 'v1.0-draft',
  children,
  tableOfContents = [],
}) => {
  const location = useLocation();

  const navLinks = [
    { name: 'Privacy Policy', path: '/privacy-policy', icon: <Shield className="w-4 h-4" /> },
    { name: 'Terms of Service', path: '/terms', icon: <FileText className="w-4 h-4" /> },
    { name: 'Refund & Cancellation', path: '/refund-policy', icon: <RefreshCw className="w-4 h-4" /> },
    { name: 'Cookie Policy', path: '/cookie-policy', icon: <Cookie className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] pb-20">
      {/* Header */}
      <header className="bg-[#F7F7F7] border-b border-[#EBEBEB] py-12 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to EatLays
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-[13px] font-semibold text-[#E23744] mb-2">
                Legal & privacy · {version}
              </p>
              <h1 className="font-display font-bold text-[34px] sm:text-[44px] text-[#222222] tracking-[-0.03em] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[15px] sm:text-[16px] text-[#6A6A6A] mt-3 max-w-2xl leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="shrink-0">
              <span className="px-4 py-2 rounded-full bg-[#FFFFFF] border border-[#EBEBEB] text-[13px] font-medium text-[#6A6A6A] inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#E23744]" /> Updated {lastUpdated}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 mt-8">
        <InfoNotice type="prototype" title="Academic & Prototype Status Disclosure">
          <p>
            <strong>EatLays</strong> is an independent campus food pre-ordering prototype currently active in a university testbed environment (Lovely Professional University campus canteens).
            EatLays is <strong>not</strong> registered as a commercial company, partnership, or startup entity, does not possess a GSTIN registration, and does not claim official certification under the Digital Personal Data Protection Act, 2023.
            All in-app digital payments are simulated or handled via cash on pickup/delivery.
          </p>
        </InfoNotice>
      </div>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="lg:col-span-1">
            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-5 sticky top-24 space-y-5">
              <div>
                <h3 className="font-display font-semibold text-[13px] text-[#6A6A6A] mb-3 px-2">
                  Documents
                </h3>
                <nav className="space-y-1">
                  {navLinks.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-colors ${
                          isActive
                            ? 'bg-[#FFFFFF] text-[#222222] font-semibold border border-[#EBEBEB]'
                            : 'text-[#6A6A6A] hover:text-[#222222] hover:bg-[#FFFFFF]/60 font-medium'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={isActive ? 'text-[#E23744]' : 'text-[#8C8C8C]'}>{item.icon}</span>
                          <span>{item.name}</span>
                        </div>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#E23744]" />}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {tableOfContents.length > 0 && (
                <div className="pt-4 border-t border-[#EBEBEB]">
                  <h4 className="font-display font-semibold text-[12px] text-[#8C8C8C] mb-2.5 px-2">
                    On this page
                  </h4>
                  <ul className="space-y-1.5 text-[13px] text-[#6A6A6A] px-2">
                    {tableOfContents.map((section, idx) => (
                      <li key={idx}>
                        <a href={`#${section.id}`} className="hover:text-[#E23744] transition-colors block py-0.5 line-clamp-1">
                          {section.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-4 border-t border-[#EBEBEB] text-[12px] text-[#6A6A6A] px-2 space-y-1">
                <p className="font-semibold text-[#222222]">Questions?</p>
                <p className="text-[#E23744] font-medium">privacy@eatlays.campus</p>
              </div>
            </div>
          </aside>

          <main className="lg:col-span-3">
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-10 space-y-8">
              {children}

              <div className="mt-12 pt-8 border-t border-[#EBEBEB] flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#6A6A6A]">
                <p>EatLays Campus Prototype · Ref: {version}</p>
                <a
                  href="#top"
                  className="text-[#E23744] hover:text-[#B71C2B] font-semibold transition-colors"
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Back to top
                </a>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default LegalLayout;
