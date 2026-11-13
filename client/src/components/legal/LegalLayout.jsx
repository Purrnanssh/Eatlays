import { Link, useLocation } from 'react-router-dom';
import { 
  Shield, FileText, RefreshCw, Cookie, ArrowLeft, 
  Calendar, AlertTriangle, ExternalLink, ChevronRight 
} from 'lucide-react';
import InfoNotice from './InfoNotice';

const LegalLayout = ({ 
  title, 
  subtitle, 
  lastUpdated = 'November 2026', 
  version = 'v1.0-draft',
  children,
  tableOfContents = []
}) => {
  const location = useLocation();

  const navLinks = [
    { name: 'Privacy Policy', path: '/privacy-policy', icon: <Shield className="w-4 h-4" /> },
    { name: 'Terms of Service', path: '/terms', icon: <FileText className="w-4 h-4" /> },
    { name: 'Refund & Cancellation', path: '/refund-policy', icon: <RefreshCw className="w-4 h-4" /> },
    { name: 'Cookie Policy', path: '/cookie-policy', icon: <Cookie className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] pb-20">
      {/* Top Banner Notice */}
      <div className="bg-[#101710] border-b border-[#263323] py-2.5 px-4 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#8FFF00]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-bold uppercase tracking-wider text-[11px]">
              Prototype Documentation – Pre-Launch Review Draft
            </span>
          </div>
          <div className="flex items-center gap-4 text-[#929B90] text-[11px]">
            <span>Version: <strong className="text-[#F5F7F2]">{version}</strong></span>
            <span>•</span>
            <span>Last Updated: <strong className="text-[#F5F7F2]">{lastUpdated}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="relative bg-gradient-to-b from-[#101710] to-[#050705] border-b border-[#263323] py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#8FFF00]/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto relative">
          <Link 
            to="/" 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] hover:text-[#A3FF12] mb-6 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to EatLays Campus Portal
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#151F15] border border-[#8FFF00]/30 text-[#8FFF00] text-xs font-bold uppercase tracking-wider mb-3">
                Legal & Privacy Center
              </span>
              <h1 className="font-display font-black text-3xl sm:text-5xl text-[#F5F7F2] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm sm:text-base text-[#B1B9AF] mt-3 max-w-3xl leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="shrink-0 flex flex-wrap items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-xl bg-[#101710] border border-[#263323] text-xs font-bold text-[#8FFF00] flex items-center gap-1.5 shadow-sm">
                <Calendar className="w-3.5 h-3.5" /> Effective: {lastUpdated}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Prototype Status Callout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <InfoNotice type="prototype" title="Academic & Prototype Status Disclosure">
          <p>
            <strong>EatLays</strong> is an independent campus food pre-ordering prototype currently active in a closed university testbed environment (Lovely Professional University campus canteens). 
            EatLays is <strong>not</strong> registered as a commercial company, partnership, or startup entity, does not possess a GSTIN registration, and does not claim official certification under the Digital Personal Data Protection Act, 2023. 
            All food kiosk partners participate informally for prototype evaluation, and all in-app payments are currently simulated or handled via cash-on-counter pickup.
          </p>
        </InfoNotice>
      </div>

      {/* Content Container with Sidebar Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sticky Sidebar Navigation */}
          <aside className="lg:col-span-1 space-y-6">
            <div className="bg-[#101710] border border-[#263323] rounded-3xl p-5 shadow-xl sticky top-24 space-y-5">
              <div>
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-[#8FFF00] mb-3">
                  Legal Documents
                </h3>
                <nav className="space-y-1.5">
                  {navLinks.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`flex items-center justify-between p-2.5 rounded-xl text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-[#151F15] text-[#8FFF00] border border-[#8FFF00]/40 shadow-[0_0_12px_rgba(143,255,0,0.15)]'
                            : 'text-[#B1B9AF] hover:text-[#F5F7F2] hover:bg-[#151F15]/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {item.icon}
                          <span>{item.name}</span>
                        </div>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#8FFF00]" />}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Table of Contents if provided */}
              {tableOfContents.length > 0 && (
                <div className="pt-4 border-t border-[#263323]">
                  <h4 className="font-display font-bold text-[11px] uppercase tracking-wider text-[#929B90] mb-2.5">
                    On This Page
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[#B1B9AF]">
                    {tableOfContents.map((section, idx) => (
                      <li key={idx}>
                        <a
                          href={`#${section.id}`}
                          className="hover:text-[#8FFF00] transition-colors block py-0.5 line-clamp-1"
                        >
                          {section.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Contact Notice */}
              <div className="pt-4 border-t border-[#263323] text-xs text-[#929B90] space-y-1">
                <p className="font-bold text-[#F5F7F2]">Questions or Grievances?</p>
                <p className="text-[11px]">
                  Campus Dining Prototype Lead: <br />
                  <span className="font-mono text-[#8FFF00]">[privacy@eatlays.campus]</span>
                </p>
              </div>
            </div>
          </aside>

          {/* Main Document Content */}
          <main className="lg:col-span-3">
            <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8">
              {children}

              {/* Document Signoff / Pre-Launch Notice */}
              <div className="mt-12 pt-8 border-t border-[#263323] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#929B90]">
                <p>EatLays Campus Pre-Order Initiative • Document Ref: {version}</p>
                <a 
                  href="#top" 
                  className="text-[#8FFF00] hover:text-[#A3FF12] font-bold"
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  ↑ Return to Top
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

