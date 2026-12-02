import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  CreditCard,
  RotateCcw,
  Coins,
  Building,
  Scale,
  Shield,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';

const SECTIONS = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Consolidated financial position & health',
    icon: LayoutDashboard,
    active: true,
  },
  {
    id: 'collections',
    label: 'Collections',
    description: 'Post-delivery cash & UPI collections',
    icon: Wallet,
    active: true,
  },
  {
    id: 'payments',
    label: 'Prepaid Payments',
    description: 'Payment gateway captured transactions',
    icon: CreditCard,
    active: true,
  },
  {
    id: 'refunds',
    label: 'Refunds',
    description: 'Customer refunds & channel attribution',
    icon: RotateCcw,
    active: true,
  },
  {
    id: 'earnings',
    label: 'Earnings',
    description: 'Partner delivery earnings & status',
    icon: Coins,
    active: true,
  },
  {
    id: 'settlements',
    label: 'Settlements',
    description: 'Weekly settlement batches & payouts',
    icon: Building,
    active: true,
  },
  {
    id: 'reconciliation',
    label: 'Reconciliation',
    description: 'Multi-way cross-channel ledger parity',
    icon: Scale,
    active: true,
  },
];

export default function FinancialDashboardLayout({
  activeTab = 'overview',
  onSelectTab = () => {},
  children,
}) {
  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] flex flex-col">
      {/* Top Breadcrumb & Authority Ribbon */}
      <div className="bg-[#090D09] border-b border-[#263323] px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#929B90]">
          <Link
            to="/admin"
            className="hover:text-[#A7D129] flex items-center gap-1.5 transition-colors font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Campus Admin
          </Link>
          <span className="text-[#263323]">/</span>
          <span className="text-[#B1B9AF]">Minute Man</span>
          <span className="text-[#263323]">/</span>
          <span className="text-[#A7D129] font-bold">Financial Operations</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#121A12] border border-[#A7D129]/30 text-[#A7D129] text-[11px] font-bold">
            <Shield className="w-3 h-3" /> Master Admin Authoritative View
          </span>
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded bg-[#1A221A] text-[#929B90] text-[10px] uppercase font-bold tracking-wider">
            Read-Only Operations
          </span>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-64 lg:w-72 bg-[#0A0F0A] border-r border-[#263323] p-4 sm:p-5 flex flex-col justify-between shrink-0">
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#141F14] border border-[#263323] flex items-center justify-center text-[#A7D129] shadow-inner">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h1 className="font-display font-black text-sm text-[#F5F7F2] leading-tight">
                    Financial Operations
                  </h1>
                  <p className="text-[10px] text-[#A7D129] font-bold uppercase tracking-wider">
                    Minute Man Dashboard
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-[#929B90] mt-2.5 leading-relaxed">
                Consolidated multi-model accounting ledger, intake tracking, and operational discrepancy monitoring.
              </p>
            </div>

            {/* Navigation Tabs */}
            <nav className="space-y-1">
              <div className="px-2 pb-1 text-[10px] font-bold text-[#929B90] uppercase tracking-wider">
                Financial Modules
              </div>
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const isCurrent = activeTab === section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => onSelectTab(section.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                      isCurrent
                        ? 'bg-[#152415] text-[#A7D129] border border-[#A7D129]/40 shadow-[0_0_12px_rgba(167,209,41,0.15)]'
                        : 'text-[#B1B9AF] hover:text-[#F5F7F2] hover:bg-[#121A12] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[#A7D129]' : 'text-[#929B90]'}`} />
                      <div className="truncate">
                        <p className="leading-tight truncate">{section.label}</p>
                        <p className="text-[10px] font-normal text-[#929B90] truncate">
                          {section.description}
                        </p>
                      </div>
                    </div>
                    {isCurrent && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A7D129]"></span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Context Footer in Sidebar */}
          <div className="pt-4 mt-6 border-t border-[#1E281E] space-y-2">
            <div className="bg-[#0E150E] p-3 rounded-xl border border-[#202B20] text-[11px] text-[#929B90] space-y-1">
              <p className="font-bold text-[#B1B9AF]">Accounting Scope</p>
              <p className="leading-relaxed text-[10px]">
                Covers offline collections, prepaid gateway, refund engine, partner earnings, settlements, and reconciliations.
              </p>
            </div>
            <Link
              to="/admin"
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold text-[#B1B9AF] hover:text-[#A7D129] bg-[#121612] hover:bg-[#162216] border border-[#222E22] transition-colors"
            >
              <ExternalLink className="w-3 h-3" /> Return to Campus Suite
            </Link>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
