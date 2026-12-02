import React, { useMemo } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import FinancialDashboardLayout from '../../components/admin/financial/FinancialDashboardLayout';
import FinancialOverviewView from '../../components/admin/financial/FinancialOverviewView';
import CollectionsView from '../../components/admin/financial/modules/CollectionsView';
import PrepaidPaymentsView from '../../components/admin/financial/modules/PrepaidPaymentsView';
import RefundsView from '../../components/admin/financial/modules/RefundsView';
import EarningsView from '../../components/admin/financial/modules/EarningsView';
import SettlementsView from '../../components/admin/financial/modules/SettlementsView';
import ReconciliationView from '../../components/admin/financial/modules/ReconciliationView';

/**
 * Master Admin Financial Dashboard Page
 * 
 * Secure, read-only operational dashboard providing financial aggregates,
 * channel breakdowns, discrepancy tracking, and module-level records inspection.
 * Restricted strictly to authorized Master Admin users.
 */
export default function FinancialDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  // Determine active tab from pathname or query param
  const activeTab = useMemo(() => {
    const path = location.pathname.toLowerCase();
    if (path.includes('/admin/collections')) return 'collections';
    if (path.includes('/admin/payments')) return 'payments';
    if (path.includes('/admin/refunds')) return 'refunds';
    if (path.includes('/admin/earnings')) return 'earnings';
    if (path.includes('/admin/settlements')) return 'settlements';
    if (path.includes('/admin/reconciliation')) return 'reconciliation';

    const tabParam = searchParams.get('tab');
    const validTabs = ['overview', 'collections', 'payments', 'refunds', 'earnings', 'settlements', 'reconciliation'];
    if (tabParam && validTabs.includes(tabParam.toLowerCase())) {
      return tabParam.toLowerCase();
    }
    return 'overview';
  }, [location.pathname, searchParams]);

  const handleSelectTab = (newTab) => {
    setSearchParams({ tab: newTab });
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'collections':
        return <CollectionsView />;
      case 'payments':
        return <PrepaidPaymentsView />;
      case 'refunds':
        return <RefundsView />;
      case 'earnings':
        return <EarningsView />;
      case 'settlements':
        return <SettlementsView />;
      case 'reconciliation':
        return <ReconciliationView />;
      case 'overview':
      default:
        return <FinancialOverviewView />;
    }
  };

  return (
    <FinancialDashboardLayout activeTab={activeTab} onSelectTab={handleSelectTab}>
      {renderActiveView()}
    </FinancialDashboardLayout>
  );
}
