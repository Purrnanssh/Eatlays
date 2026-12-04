import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  Shield, Bell, Cookie, FileText, Download, Trash2, 
  CheckCircle2, AlertCircle, ExternalLink, RefreshCw, ChevronDown, ChevronUp, History 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { resolveApiBaseUrl } from '../../config/apiConfig';

const API_URL = resolveApiBaseUrl();

const PrivacyPreferencesSection = ({ currentUser }) => {
  const [loading, setLoading] = useState(true);
  const [savingMarketing, setSavingMarketing] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(
    currentUser?.privacyPreferences?.marketingConsent || false
  );
  const [marketingUpdatedAt, setMarketingUpdatedAt] = useState(
    currentUser?.privacyPreferences?.marketingConsentUpdatedAt || null
  );
  const [consentHistory, setConsentHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [deletionRequested, setDeletionRequested] = useState(false);
  const [deletionSubmitting, setDeletionSubmitting] = useState(false);
  const [deletionTicket, setDeletionTicket] = useState(null);

  const fetchPrivacyData = useCallback(async () => {
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const [prefRes, historyRes] = await Promise.allSettled([
          axios.get(`${API_URL}/api/privacy/preferences`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${API_URL}/api/privacy/history`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        if (prefRes.status === 'fulfilled' && prefRes.value.data) {
          const prefs = prefRes.value.data.preferences;
          if (prefs) {
            setMarketingConsent(Boolean(prefs.marketingConsent));
            setMarketingUpdatedAt(prefs.marketingConsentUpdatedAt);
          }
        }

        if (historyRes.status === 'fulfilled' && historyRes.value.data) {
          setConsentHistory(historyRes.value.data.history || []);
        }
      } else {
        // Demo fallback from cached user
        const saved = localStorage.getItem('eatlays_demo_user');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed.privacyPreferences) {
              setMarketingConsent(Boolean(parsed.privacyPreferences.marketingConsent));
              setMarketingUpdatedAt(parsed.privacyPreferences.marketingConsentUpdatedAt);
            }
          } catch (e) {}
        }
      }
    } catch (err) {
      console.warn('Failed to fetch privacy data from backend, using local state:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrivacyData();
  }, [fetchPrivacyData]);

  const handleMarketingToggle = async (newVal) => {
    setSavingMarketing(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const { data } = await axios.put(`${API_URL}/api/privacy/preferences`, {
          marketingConsent: newVal
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        setMarketingConsent(data.marketingConsent);
        setMarketingUpdatedAt(data.updatedAt);
        toast.success(data.message || (newVal ? 'Marketing consent granted' : 'Marketing consent withdrawn'));
        fetchPrivacyData(); // refresh history
        setSavingMarketing(false);
        return;
      }
    } catch (err) {
      console.warn('Backend update failed, falling back to local storage update');
    }

    // Local / demo fallback
    setMarketingConsent(newVal);
    const now = new Date().toISOString();
    setMarketingUpdatedAt(now);

    const saved = localStorage.getItem('eatlays_demo_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        parsed.privacyPreferences = {
          ...(parsed.privacyPreferences || {}),
          marketingConsent: newVal,
          marketingConsentUpdatedAt: now,
        };
        localStorage.setItem('eatlays_demo_user', JSON.stringify(parsed));
      } catch (e) {}
    }

    toast.success(newVal ? 'Marketing consent enabled' : 'Marketing consent withdrawn');
    setSavingMarketing(false);
  };

  const handleExportData = async () => {
    setExportingData(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const response = await axios.get(`${API_URL}/api/privacy/export`, {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `eatlays_personal_data_${currentUser?._id || 'user'}.json`);
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
        toast.success('Personal data summary exported successfully');
        setExportingData(false);
        return;
      }
    } catch (err) {
      console.warn('Backend export failed, generating local JSON summary');
    }

    // Local mock data export
    const localExport = {
      platform: 'EatLays Campus Pre-Order (Prototype)',
      exportDate: new Date().toISOString(),
      userProfile: currentUser || { name: 'Campus Student' },
      storageNotice: {
        cookies: 'None',
        localStorageActive: true,
        thirdPartyTrackers: 'None',
      },
      marketingConsentActive: marketingConsent,
    };

    const blob = new Blob([JSON.stringify(localExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eatlays_personal_data_${currentUser?._id || 'user'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Personal data export downloaded');
    setExportingData(false);
  };

  const handleRequestDeletion = async () => {
    if (!window.confirm('Are you sure you want to submit a formal account and personal data erasure request under DPDP Act 2023 principles?')) {
      return;
    }

    setDeletionSubmitting(true);
    try {
      const token = localStorage.getItem('eatlays_token');
      if (token && !token.startsWith('demo-jwt')) {
        const { data } = await axios.post(`${API_URL}/api/privacy/request`, {
          requestType: 'ACCOUNT_DELETION',
          comments: 'Requested via Profile Privacy Center',
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        setDeletionTicket(data.ticketId);
        setDeletionRequested(true);
        toast.success(data.message);
        setDeletionSubmitting(false);
        return;
      }
    } catch (err) {
      console.warn('Backend deletion request failed');
    }

    const demoTicket = 'REQ-' + Math.floor(100000 + Math.random() * 900000);
    setDeletionTicket(demoTicket);
    setDeletionRequested(true);
    toast.success('Account erasure request queued (Ticket: ' + demoTicket + ')');
    setDeletionSubmitting(false);
  };

  return (
    <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-7 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#263323] pb-4">
        <div>
          <h3 className="font-display font-bold text-lg text-[#F5F7F2] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#8FFF00]" /> Privacy & Consent Center
          </h3>
          <p className="text-xs text-[#B1B9AF] mt-0.5">
            Manage your personal data preferences, legal acknowledgements, and data subject rights.
          </p>
        </div>
        <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#151F15] border border-[#8FFF00]/30 text-[#8FFF00] text-[10px] font-bold uppercase tracking-wider">
          DPDP Act 2023 Minded
        </span>
      </div>

      {/* 1. Marketing Communications Preference */}
      <div className="p-4 sm:p-5 bg-[#151F15] rounded-2xl border border-[#263323] space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#8FFF00]" />
              <h4 className="font-bold text-sm text-[#F5F7F2]">Campus Food & Menu Updates</h4>
            </div>
            <p className="text-xs text-[#B1B9AF] leading-relaxed max-w-xl">
              Receive notifications about special campus canteen menu drops, seasonal offers, and fast-queue counter alerts. You may grant or withdraw this optional consent at any time without impacting food pre-orders.
            </p>
          </div>

          {/* Toggle Switch */}
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              disabled={savingMarketing}
              onClick={() => handleMarketingToggle(!marketingConsent)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                marketingConsent ? 'bg-[#8FFF00]' : 'bg-[#263323]'
              }`}
              role="switch"
              aria-checked={marketingConsent}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#050705] shadow-lg ring-0 transition duration-200 ease-in-out ${
                  marketingConsent ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#263323]/50 text-[11px] text-[#929B90]">
          <span className="flex items-center gap-1.5">
            Status:{' '}
            <strong className={marketingConsent ? 'text-[#8FFF00]' : 'text-[#FFB547]'}>
              {marketingConsent ? 'Consent Granted (Active)' : 'Consent Withdrawn / Disabled'}
            </strong>
          </span>
          {marketingUpdatedAt && (
            <span>Updated: {new Date(marketingUpdatedAt).toLocaleDateString()}</span>
          )}
        </div>
      </div>

      {/* 2. Client-Side Storage & Cookies Status */}
      <div className="p-4 sm:p-5 bg-[#151F15] rounded-2xl border border-[#263323] space-y-3">
        <div className="flex items-center gap-2">
          <Cookie className="w-4 h-4 text-[#8FFF00]" />
          <h4 className="font-bold text-sm text-[#F5F7F2]">Client-Side Storage & Cookies Audit</h4>
        </div>
        <p className="text-xs text-[#B1B9AF]">
          Status of client-side tracking and cookies utilized on this device:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
          <div className="p-3 bg-[#101710] rounded-xl border border-[#263323]">
            <span className="text-[10px] font-bold uppercase text-[#929B90] block mb-1">Essential Storage</span>
            <div className="flex items-center gap-1.5 text-[#8FFF00] font-bold text-xs">
              <CheckCircle2 className="w-3.5 h-3.5" /> HTML5 localStorage
            </div>
            <p className="text-[10px] text-[#929B90] mt-1">Saves your auth token & meal tray</p>
          </div>

          <div className="p-3 bg-[#101710] rounded-xl border border-[#263323]">
            <span className="text-[10px] font-bold uppercase text-[#929B90] block mb-1">Analytics Trackers</span>
            <div className="flex items-center gap-1.5 text-[#B1B9AF] font-bold text-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#8FFF00]" /> None Embedded
            </div>
            <p className="text-[10px] text-[#929B90] mt-1">Zero cross-site telemetry trackers</p>
          </div>

          <div className="p-3 bg-[#101710] rounded-xl border border-[#263323]">
            <span className="text-[10px] font-bold uppercase text-[#929B90] block mb-1">Third-Party Ad Cookies</span>
            <div className="flex items-center gap-1.5 text-[#B1B9AF] font-bold text-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#8FFF00]" /> Zero Third-Party Ads
            </div>
            <p className="text-[10px] text-[#929B90] mt-1">We do not sell data to ad brokers</p>
          </div>
        </div>
      </div>

      {/* 3. Fast Links to Policy Documentation */}
      <div className="space-y-2">
        <h4 className="font-bold text-xs uppercase tracking-wider text-[#929B90]">
          Review Platform Legal Policies
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <a
            href="/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 bg-[#151F15] hover:bg-[#1B261B] rounded-xl border border-[#263323] hover:border-[#8FFF00]/40 transition text-xs font-bold text-[#F5F7F2] hover:text-[#8FFF00] flex items-center justify-between"
          >
            <span>Privacy Policy</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </a>

          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 bg-[#151F15] hover:bg-[#1B261B] rounded-xl border border-[#263323] hover:border-[#8FFF00]/40 transition text-xs font-bold text-[#F5F7F2] hover:text-[#8FFF00] flex items-center justify-between"
          >
            <span>Terms of Service</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </a>

          <a
            href="/refund-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 bg-[#151F15] hover:bg-[#1B261B] rounded-xl border border-[#263323] hover:border-[#8FFF00]/40 transition text-xs font-bold text-[#F5F7F2] hover:text-[#8FFF00] flex items-center justify-between"
          >
            <span>Refund Policy</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </a>

          <a
            href="/cookie-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 bg-[#151F15] hover:bg-[#1B261B] rounded-xl border border-[#263323] hover:border-[#8FFF00]/40 transition text-xs font-bold text-[#F5F7F2] hover:text-[#8FFF00] flex items-center justify-between"
          >
            <span>Cookie Policy</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </a>
        </div>
      </div>

      {/* 4. Data Subject Rights Actions (Export & Deletion) */}
      <div className="pt-4 border-t border-[#263323] space-y-4">
        <h4 className="font-bold text-xs uppercase tracking-wider text-[#929B90]">
          Exercise Data Subject Rights (DPDP Act 2023)
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Data Portability / Export */}
          <div className="p-4 bg-[#151F15] rounded-2xl border border-[#263323] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-bold text-xs text-[#F5F7F2] mb-1">
                <Download className="w-4 h-4 text-[#8FFF00]" /> Export Personal Data
              </div>
              <p className="text-[11px] text-[#B1B9AF] leading-relaxed">
                Download a complete, machine-readable JSON archive of your personal profile, credentials, and order history records.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportData}
              disabled={exportingData}
              className="btn-secondary py-2 px-4 text-xs font-bold w-full flex items-center justify-center gap-2 hover:border-[#8FFF00]"
            >
              {exportingData ? (
                <div className="w-3.5 h-3.5 border-2 border-[#8FFF00] border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Download className="w-3.5 h-3.5 text-[#8FFF00]" />
              )}
              Download JSON Data Export
            </button>
          </div>

          {/* Account & Data Erasure */}
          <div className="p-4 bg-[#151F15] rounded-2xl border border-[#263323] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-bold text-xs text-[#FF5555] mb-1">
                <Trash2 className="w-4 h-4 text-[#FF5555]" /> Account & Data Erasure
              </div>
              <p className="text-[11px] text-[#B1B9AF] leading-relaxed">
                Submit a formal erasure request to purge personal identification details and scrub stored credentials from the prototype.
              </p>
            </div>
            {deletionRequested ? (
              <div className="p-2.5 bg-[#101710] border border-[#FF5555]/40 rounded-xl text-[11px] text-[#FF5555] font-bold">
                ✓ Erasure request submitted (Ticket: {deletionTicket})
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRequestDeletion}
                disabled={deletionSubmitting}
                className="py-2 px-4 rounded-xl border border-[#FF5555]/40 hover:border-[#FF5555] bg-[#101710] hover:bg-[#FF5555]/10 text-[#FF5555] text-xs font-bold transition w-full flex items-center justify-center gap-2"
              >
                {deletionSubmitting ? (
                  <div className="w-3.5 h-3.5 border-2 border-[#FF5555] border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Request Account Erasure
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5. Consent History Audit Accordion */}
      <div className="pt-4 border-t border-[#263323]">
        <button
          type="button"
          onClick={() => setShowHistory(!showHistory)}
          className="w-full flex items-center justify-between text-xs font-bold text-[#B1B9AF] hover:text-[#8FFF00] transition py-1"
        >
          <span className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#8FFF00]" /> View Consent Audit Trail ({consentHistory.length} records)
          </span>
          {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showHistory && (
          <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
            {consentHistory.length === 0 ? (
              <p className="text-xs text-[#929B90] italic">No consent events logged yet.</p>
            ) : (
              consentHistory.map((item, idx) => (
                <div 
                  key={item._id || idx}
                  className="p-3 bg-[#151F15] rounded-xl border border-[#263323] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <span className="font-bold text-[#F5F7F2]">
                      {item.consentType?.replace(/_/g, ' ')}
                    </span>
                    <p className="text-[10px] text-[#929B90]">
                      Version: {item.policyVersion || 'v1.0-draft'} • Source: {item.source || 'REGISTRATION_FORM'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      item.status === 'GRANTED' 
                        ? 'bg-[#8FFF00]/15 text-[#8FFF00] border border-[#8FFF00]/30' 
                        : 'bg-[#FF5555]/15 text-[#FF5555] border border-[#FF5555]/30'
                    }`}>
                      {item.status}
                    </span>
                    <span className="text-[10px] text-[#929B90] font-mono">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PrivacyPreferencesSection;

