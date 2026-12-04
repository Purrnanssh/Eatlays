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
  { id: 'overview', label: 'Overview', description: 'Consolidated financial position & health', icon: LayoutDashboard },
  { id: 'collections', label: 'Collections', description: 'Post-delivery cash & UPI collections', icon: Wallet },
  { id: 'payments', label: 'Prepaid Payments', description: 'Payment gateway captured transactions', icon: CreditCard },
  { id: 'refunds', label: 'Refunds', description: 'Customer refunds & channel attribution', icon: RotateCcw },
  { id: 'earnings', label: 'Earnings', description: 'Partner delivery earnings & status', icon: Coins },
  { id: 'settlements', label: 'Settlements', description: 'Weekly settlement batches & payouts', icon: Building },
  { id: 'reconciliation', label: 'Reconciliation', description: 'Multi-way cross-channel ledger parity', icon: Scale },
];

export default function FinancialDashboardLayout({
  activeTab = 'overview',
  onSelectTab = () => {},
  children,
}) {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] flex flex-col">
      {/* Top Breadcrumb */}
      <div className="bg-[#F7F7F7] border-b border-[#EBEBEB] px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
        <div className="flex items-center gap-2 text-[#6A6A6A]">
          <Link to="/admin" className="hover:text-[#222222] flex items-center gap-1.5 transition-colors font-medium">
            <ArrowLeft className="w-3.5 h-3.5" /> Campus Admin
          </Link>
          <span className="text-[#DDDDDD]">/</span>
          <span>Minute Man</span>
          <span className="text-[#DDDDDD]">/</span>
          <span className="text-[#E23744] font-semibold">Financial Operations</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#EBEBEB] text-[#222222] text-[12px] font-medium">
            <Shield className="w-3.5 h-3.5 text-[#E23744]" /> Master Admin View
          </span>
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#FFFFFF] border border-[#EBEBEB] text-[#6A6A6A] text-[11px] font-medium">
            Read-only
          </span>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Mobile Horizontal Module Picker */}
        <div className="md:hidden bg-[#FFFFFF] border-b border-[#EBEBEB] px-4 py-3">
          <nav aria-label="Financial modules" className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 pb-0.5">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const isCurrent = activeTab === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => onSelectTab(section.id)}
                  className={`shrink-0 inline-flex items-center gap-2 h-10 px-3.5 rounded-full text-[13px] whitespace-nowrap border transition-colors ${
                    isCurrent
                      ? 'bg-[#222222] border-[#222222] text-white font-semibold'
                      : 'bg-[#F7F7F7] border-[#EBEBEB] text-[#484848] font-medium'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isCurrent ? 'text-white' : 'text-[#E23744]'}`} />
                  <span>{section.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-64 lg:w-72 bg-[#F7F7F7] border-r border-[#EBEBEB] p-5 flex-col justify-between shrink-0">
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFF1F2] border border-[#FFE1E4] flex items-center justify-center text-[#E23744]">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h1 className="font-display font-bold text-[15px] text-[#222222] leading-tight">
                    Financial Operations
                  </h1>
                  <p className="text-[12px] text-[#6A6A6A]">Minute Man ledger</p>
                </div>
              </div>
              <p className="text-[12px] text-[#6A6A6A] mt-3 leading-relaxed">
                Consolidated accounting ledger, intake tracking, and discrepancy monitoring.
              </p>
            </div>

            <nav className="space-y-1">
              <div className="px-2 pb-1 text-[11px] font-semibold text-[#8C8C8C]">
                Modules
              </div>
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const isCurrent = activeTab === section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => onSelectTab(section.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] transition-colors text-left ${
                      isCurrent
                        ? 'bg-[#FFFFFF] text-[#222222] font-semibold border border-[#EBEBEB] shadow-subtle'
                        : 'text-[#6A6A6A] hover:text-[#222222] hover:bg-[#FFFFFF]/70 border border-transparent font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[#E23744]' : 'text-[#8C8C8C]'}`} />
                      <div className="truncate">
                        <p className="leading-tight truncate">{section.label}</p>
                        <p className="text-[11px] font-normal text-[#8C8C8C] truncate">
                          {section.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-5 mt-6 border-t border-[#EBEBEB] space-y-3">
            <div className="bg-[#FFFFFF] p-3.5 rounded-xl border border-[#EBEBEB] text-[12px] text-[#6A6A6A] space-y-1">
              <p className="font-semibold text-[#222222]">Accounting scope</p>
              <p className="leading-relaxed text-[11px]">
                Covers offline collections, prepaid gateway, refunds, partner earnings, settlements, and reconciliations.
              </p>
            </div>
            <Link
              to="/admin"
              className="btn-secondary w-full py-2 text-[12px]"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Return to Campus Admin
            </Link>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-8 overflow-y-auto bg-[#FFFFFF]">
          {children}
        </main>
      </div>
    </div>
  );
}
