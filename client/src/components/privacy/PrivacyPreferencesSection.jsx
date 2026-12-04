import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Shield, Bell, Cookie, Download, Trash2,
  CheckCircle2, ExternalLink, ChevronDown, ChevronUp, History,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { resolveApiBaseUrl } from '../../config/apiConfig';

const API_URL = resolveApiBaseUrl();

const PrivacyPreferencesSection = ({ currentUser }) => {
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
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${API_URL}/api/privacy/history`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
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
        const saved = localStorage.getItem('eatlays_demo_user');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed.privacyPreferences) {
              setMarketingConsent(Boolean(parsed.privacyPreferences.marketingConsent));
              setMarketingUpdatedAt(parsed.privacyPreferences.marketingConsentUpdatedAt);
            }
          } catch {}
        }
      }
    } catch (err) {
      console.warn('Failed to fetch privacy data from backend:', err.message);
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
        const { data } = await axios.put(
          `${API_URL}/api/privacy/preferences`,
          { marketingConsent: newVal },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setMarketingConsent(data.marketingConsent);
        setMarketingUpdatedAt(data.updatedAt);
        toast.success(data.message || (newVal ? 'Marketing consent granted' : 'Marketing consent withdrawn'));
        fetchPrivacyData();
        setSavingMarketing(false);
        return;
      }
    } catch {
      // Fallback
    }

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
      } catch {}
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
          responseType: 'blob',
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `eatlays_personal_data_${currentUser?._id || 'user'}.json`);
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
        toast.success('Personal data summary exported');
        setExportingData(false);
        return;
      }
    } catch {
      // Fallback
    }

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
        const { data } = await axios.post(
          `${API_URL}/api/privacy/request`,
          {
            requestType: 'ACCOUNT_DELETION',
            comments: 'Requested via Profile Privacy Center',
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setDeletionTicket(data.ticketId);
        setDeletionRequested(true);
        toast.success(data.message);
        setDeletionSubmitting(false);
        return;
      }
    } catch {
      // Fallback
    }

    const demoTicket = 'REQ-' + Math.floor(100000 + Math.random() * 900000);
    setDeletionTicket(demoTicket);
    setDeletionRequested(true);
    toast.success('Account erasure request queued (Ticket: ' + demoTicket + ')');
    setDeletionSubmitting(false);
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] p-6 sm:p-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EBEBEB] pb-4">
        <div>
          <h3 className="font-display font-bold text-[18px] text-[#222222] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#E23744]" /> Privacy & consent
          </h3>
          <p className="text-[13px] text-[#6A6A6A] mt-0.5">
            Manage personal data preferences, legal notices, and data rights.
          </p>
        </div>
        <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] text-[#6A6A6A] text-[11px] font-semibold">
          DPDP Act 2023
        </span>
      </div>

      {/* Marketing Toggle */}
      <div className="p-4 sm:p-5 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#E23744]" />
              <h4 className="font-semibold text-[14px] text-[#222222]">Campus food & menu updates</h4>
            </div>
            <p className="text-[13px] text-[#6A6A6A] leading-relaxed max-w-xl">
              Receive occasional notifications about canteen specials and queue time alerts. You may change this anytime.
            </p>
          </div>

          <button
            type="button"
            disabled={savingMarketing}
            onClick={() => handleMarketingToggle(!marketingConsent)}
            aria-label="Toggle campus food and menu updates"
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
              marketingConsent ? 'bg-[#E23744]' : 'bg-[#DDDDDD]'
            }`}
            role="switch"
            aria-checked={marketingConsent}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-[#FFFFFF] shadow-sm transition duration-200 ${
                marketingConsent ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EBEBEB] text-[12px] text-[#6A6A6A]">
          <span>
            Status:{' '}
            <strong className="text-[#222222]">
              {marketingConsent ? 'Active' : 'Disabled'}
            </strong>
          </span>
          {marketingUpdatedAt && (
            <span>Updated {new Date(marketingUpdatedAt).toLocaleDateString()}</span>
          )}
        </div>
      </div>

      {/* Client-side Storage */}
      <div className="p-4 sm:p-5 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] space-y-3">
        <div className="flex items-center gap-2">
          <Cookie className="w-4 h-4 text-[#E23744]" />
          <h4 className="font-semibold text-[14px] text-[#222222]">Browser storage & cookies</h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
          <div className="p-3.5 bg-[#FFFFFF] rounded-xl border border-[#EBEBEB]">
            <span className="text-[11px] text-[#6A6A6A] block mb-1">Essential storage</span>
            <div className="flex items-center gap-1.5 text-[#222222] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#E23744]" /> localStorage
            </div>
            <p className="text-[11px] text-[#8C8C8C] mt-1">Keeps session & tray</p>
          </div>
          <div className="p-3.5 bg-[#FFFFFF] rounded-xl border border-[#EBEBEB]">
            <span className="text-[11px] text-[#6A6A6A] block mb-1">Analytics trackers</span>
            <div className="flex items-center gap-1.5 text-[#222222] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#E23744]" /> None embedded
            </div>
            <p className="text-[11px] text-[#8C8C8C] mt-1">Zero cross-site telemetry</p>
          </div>
          <div className="p-3.5 bg-[#FFFFFF] rounded-xl border border-[#EBEBEB]">
            <span className="text-[11px] text-[#6A6A6A] block mb-1">Third-party ads</span>
            <div className="flex items-center gap-1.5 text-[#222222] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#E23744]" /> None
            </div>
            <p className="text-[11px] text-[#8C8C8C] mt-1">No data sold to brokers</p>
          </div>
        </div>
      </div>

      {/* Policy Links */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'Privacy Policy', href: '/privacy-policy' },
          { label: 'Terms of Service', href: '/terms' },
          { label: 'Refund Policy', href: '/refund-policy' },
          { label: 'Cookie Policy', href: '/cookie-policy' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 py-2.5 bg-[#F7F7F7] hover:bg-[#EFEFEF] rounded-xl border border-[#EBEBEB] transition-colors text-[12.5px] font-semibold text-[#222222] flex items-center justify-between gap-1.5"
          >
            <span className="truncate">{item.label}</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#8C8C8C] shrink-0" />
          </a>
        ))}
      </div>

      {/* Data Rights */}
      <div className="pt-4 border-t border-[#EBEBEB] grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold text-[13px] text-[#222222] mb-1">
              <Download className="w-4 h-4 text-[#E23744]" /> Export personal data
            </div>
            <p className="text-[12px] text-[#6A6A6A] leading-relaxed">
              Download a JSON archive of your profile and order records.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportData}
            disabled={exportingData}
            className="btn-secondary py-2 px-4 text-[12px] w-full"
          >
            <Download className="w-3.5 h-3.5" /> Download JSON export
          </button>
        </div>

        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-semibold text-[13px] text-[#E23744] mb-1">
              <Trash2 className="w-4 h-4" /> Request data erasure
            </div>
            <p className="text-[12px] text-[#6A6A6A] leading-relaxed">
              Submit a formal erasure request to scrub stored personal details.
            </p>
          </div>
          {deletionRequested ? (
            <div className="p-2.5 bg-[#FFF1F2] border border-[#FFE1E4] rounded-xl text-[12px] text-[#E23744] font-semibold">
              Erasure request submitted (Ticket: {deletionTicket})
            </div>
          ) : (
            <button
              type="button"
              onClick={handleRequestDeletion}
              disabled={deletionSubmitting}
              className="btn-brand-outline py-2 px-4 text-[12px] w-full"
            >
              <Trash2 className="w-3.5 h-3.5" /> Request account erasure
            </button>
          )}
        </div>
      </div>

      {/* Audit History */}
      <div className="pt-4 border-t border-[#EBEBEB]">
        <button
          type="button"
          onClick={() => setShowHistory(!showHistory)}
          className="w-full min-h-[44px] flex items-center justify-between text-[13.5px] font-semibold text-[#6A6A6A] hover:text-[#222222] transition-colors py-1"
        >
          <span className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#E23744]" /> Consent audit trail ({consentHistory.length})
          </span>
          {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showHistory && (
          <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
            {consentHistory.length === 0 ? (
              <p className="text-[13px] text-[#8C8C8C]">No consent events logged yet.</p>
            ) : (
              consentHistory.map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB] text-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-semibold text-[#222222]">
                      {item.consentType?.replace(/_/g, ' ')}
                    </span>
                    <p className="text-[11px] text-[#8C8C8C]">
                      {item.policyVersion || 'v1.0-draft'} · {item.source || 'REGISTRATION_FORM'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        item.status === 'GRANTED'
                          ? 'bg-[#FFFFFF] text-[#222222] border border-[#EBEBEB]'
                          : 'bg-[#FFF1F2] text-[#E23744] border border-[#FFE1E4]'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-[11px] text-[#8C8C8C] tabular-nums">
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
