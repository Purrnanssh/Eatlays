import { Link, useLocation } from 'react-router-dom';
import {
  Shield, FileText, RefreshCw, Cookie, ArrowLeft,
  Calendar, ChevronRight, ChevronDown,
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
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] pb-16 sm:pb-20">
      {/* Header */}
      <header className="bg-[#F7F7F7] border-b border-[#EBEBEB] py-8 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <Link
            to="/"
            className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-3 sm:mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to EatLays
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
            <div>
              <p className="text-[13px] font-semibold text-[#E23744] mb-1.5 sm:mb-2">
                Legal & privacy · {version}
              </p>
              <h1 className="font-display font-bold text-[28px] sm:text-[44px] text-[#222222] tracking-[-0.03em] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[14.5px] sm:text-[16px] text-[#6A6A6A] mt-2.5 sm:mt-3 max-w-2xl leading-relaxed">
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

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 mt-6 sm:mt-8">
        <InfoNotice type="prototype" title="Academic & Prototype Status Disclosure">
          <p>
            <strong>EatLays</strong> is an independent campus food pre-ordering prototype currently active in a university testbed environment (Lovely Professional University campus canteens).
            EatLays is <strong>not</strong> registered as a commercial company, partnership, or startup entity, does not possess a GSTIN registration, and does not claim official certification under the Digital Personal Data Protection Act, 2023.
            All in-app digital payments are simulated or handled via cash on pickup/delivery.
          </p>
        </InfoNotice>
      </div>

      {/* Mobile compact document switcher + collapsible TOC */}
      <div className="lg:hidden max-w-[1200px] mx-auto px-4 sm:px-8 mt-5 space-y-3">
        <nav aria-label="Legal documents" className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 pb-1">
          {navLinks.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full text-[13.5px] whitespace-nowrap border transition-colors ${
                  isActive
                    ? 'bg-[#222222] border-[#222222] text-white font-semibold'
                    : 'bg-[#F7F7F7] border-[#EBEBEB] text-[#484848] font-medium'
                }`}
              >
                <span className={isActive ? 'text-white' : 'text-[#E23744]'}>{item.icon}</span>
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {tableOfContents.length > 0 && (
          <details className="group bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl overflow-hidden">
            <summary className="list-none cursor-pointer min-h-[44px] px-4 py-3 flex items-center justify-between text-[13.5px] font-semibold text-[#222222]">
              <span>On this page ({tableOfContents.length} sections)</span>
              <ChevronDown className="w-4 h-4 text-[#6A6A6A] transition-transform group-open:rotate-180" />
            </summary>
            <ul className="px-3 pb-3 pt-1 border-t border-[#EBEBEB] space-y-0.5 text-[13.5px] text-[#484848]">
              {tableOfContents.map((section, idx) => (
                <li key={idx}>
                  <a
                    href={`#${section.id}`}
                    className="flex items-center min-h-[40px] px-2 rounded-lg hover:bg-white hover:text-[#E23744] transition-colors"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 mt-6 lg:mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="hidden lg:block lg:col-span-1">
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
                  <ul className="space-y-1 text-[13px] text-[#6A6A6A] px-2">
                    {tableOfContents.map((section, idx) => (
                      <li key={idx}>
                        <a href={`#${section.id}`} className="hover:text-[#E23744] transition-colors flex items-center min-h-[36px] py-1 line-clamp-1">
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
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-5 sm:p-10 space-y-8">
              {children}

              <div className="mt-10 sm:mt-12 pt-6 sm:pt-8 border-t border-[#EBEBEB] flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#6A6A6A]">
                <p>EatLays Campus Prototype · Ref: {version}</p>
                <a
                  href="#top"
                  className="inline-flex items-center min-h-[40px] px-3 rounded-full text-[#E23744] hover:bg-[#FFF1F2] font-semibold transition-colors"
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
