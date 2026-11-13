import { Link } from 'react-router-dom';
import { UtensilsCrossed, Clock, ShieldCheck } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="w-full bg-[#050705] text-[#F5F7F2] relative mt-auto border-t border-[#263323] overflow-hidden">
      {/* Subtle electric lime ambient glow at top */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-[#8FFF00]/40 to-transparent"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Col (spans 2 cols on lg) */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-[#101710] border border-[#263323] flex items-center justify-center text-[#8FFF00] shadow-[0_0_15px_rgba(143,255,0,0.18)] group-hover:border-[#8FFF00] group-hover:shadow-[0_0_20px_rgba(143,255,0,0.3)] transition-all">
                <UtensilsCrossed className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div className="flex flex-col">
                <span className="font-display font-black text-2xl tracking-tight text-[#F5F7F2]">
                  Eat<span className="text-[#8FFF00]">Lays</span>
                </span>
                <span className="text-[9px] font-bold tracking-[0.2em] text-[#929B90] uppercase leading-none">
                  ORDER SMART. SKIP THE QUEUE.
                </span>
              </div>
            </Link>

            <p className="text-sm text-[#B1B9AF] leading-relaxed max-w-sm">
              Next-generation campus food pre-ordering & queue management platform. Browse college canteens, order meals before the rush, and collect freshly prepared food at dedicated fast counters.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#263323] bg-[#101710] text-xs font-semibold text-[#8FFF00]">
                <Clock className="w-3.5 h-3.5" />
                Campus Counter Pickup Only
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#263323] bg-[#101710] text-xs font-semibold text-[#B1B9AF]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#8FFF00]" />
                Zero Service Surcharge
              </span>
            </div>
          </div>

          {/* Students Col */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[#8FFF00]">
              Students & Diners
            </h4>
            <ul className="space-y-2 text-sm text-[#B1B9AF]">
              <li>
                <Link to="/student/shops" className="hover:text-[#8FFF00] transition-colors">
                  Explore Canteens
                </Link>
              </li>
              <li>
                <Link to="/student/cart" className="hover:text-[#8FFF00] transition-colors">
                  Pre-Order Tray
                </Link>
              </li>
              <li>
                <Link to="/student/orders" className="hover:text-[#8FFF00] transition-colors">
                  Live Preparation Status
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#8FFF00] transition-colors">
                  Student Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Canteen Partners Col */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[#8FFF00]">
              Canteen Partners
            </h4>
            <ul className="space-y-2 text-sm text-[#B1B9AF]">
              <li>
                <Link to="/login" className="hover:text-[#8FFF00] transition-colors">
                  Vendor Portal Sign In
                </Link>
              </li>
              <li>
                <Link to="/vendor/dashboard" className="hover:text-[#8FFF00] transition-colors">
                  Kitchen Live Dashboard
                </Link>
              </li>
              <li>
                <Link to="/vendor/dashboard" className="hover:text-[#8FFF00] transition-colors">
                  Inventory & Stock Control
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#8FFF00] transition-colors">
                  Campus Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Campus Pickup Steps */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[#8FFF00]">
              How Pickup Works
            </h4>
            <ol className="space-y-2 text-xs text-[#B1B9AF] leading-relaxed list-decimal list-inside">
              <li>Place pre-order 5-10 mins before class break.</li>
              <li>Watch real-time status: Placed → Cooking → Ready.</li>
              <li>Flash your 4-digit token PIN at the outlet counter and collect hot food immediately.</li>
            </ol>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-10 mt-12 border-t border-[#263323] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#929B90]">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-1 sm:gap-3 text-center sm:text-left">
            <p>© {new Date().getFullYear()} EatLays Campus Pre-Order Initiative.</p>
            <span className="hidden sm:inline text-[#263323]">•</span>
            <span className="text-[11px] text-[#8FFF00]/80 font-medium">Independent Prototype • Pre-Launch Testbed</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs">
            <Link to="/privacy-policy" className="hover:text-[#8FFF00] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#8FFF00] transition-colors">
              Terms of Service
            </Link>
            <Link to="/refund-policy" className="hover:text-[#8FFF00] transition-colors">
              Refund Policy
            </Link>
            <Link to="/cookie-policy" className="hover:text-[#8FFF00] transition-colors">
              Cookie Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
