import { useState, useEffect } from 'react';
import axios from 'axios';
import { Sliders, RotateCw, Save, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MMSettingsView = () => {
  const [settings, setSettings] = useState({
    isServiceEnabled: true,
    defaultDeliveryFee: 10,
    defaultPartnerPayout: 15,
    primaryAcceptanceWindowSeconds: 15,
    fallbackAcceptanceWindowSeconds: 30,
    maxActiveOrdersPerPartner: 2,
    payAfterDeliveryEnabled: true,
    maxPayAfterDeliveryOrderValue: 300,
    maintenanceMode: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/minuteman/admin/settings');
      if (data) setSettings(data);
    } catch (err) {
      toast.error('Failed to load Minute Man settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.put('/api/minuteman/admin/settings', settings);
      toast.success('Minute Man settings updated successfully!');
      fetchSettings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex justify-center items-center text-[#E23744]">
        <RotateCw className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#EBEBEB]">
        <div>
          <h2 className="font-display font-black text-2xl text-[#222222] flex items-center gap-2">
            <Sliders className="w-6 h-6 text-[#E23744]" /> Minute Man Service Configuration
          </h2>
          <p className="text-xs text-[#6A6A6A]">
            Configure acceptance countdown windows, delivery partner payout rates, student delivery fees, and pay-after-delivery limits
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-lime px-6 py-2 rounded-xl text-xs font-black flex items-center gap-2"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Service Toggle */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 space-y-4 shadow-subtle">
          <h3 className="font-display font-bold text-base text-[#222222]">Service Status & Operations</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center justify-between p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] cursor-pointer">
              <div>
                <span className="font-bold text-xs text-[#222222] block">Enable Minute Man Service</span>
                <span className="text-[10px] text-[#6A6A6A]">Allow hostel students to place orders</span>
              </div>
              <input
                type="checkbox"
                checked={settings.isServiceEnabled}
                onChange={(e) => setSettings({ ...settings, isServiceEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#E23744]"
              />
            </label>

            <label className="flex items-center justify-between p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] cursor-pointer">
              <div>
                <span className="font-bold text-xs text-[#222222] block">Enable Pay-After-Delivery</span>
                <span className="text-[10px] text-[#6A6A6A]">Allow post-delivery online payment option</span>
              </div>
              <input
                type="checkbox"
                checked={settings.payAfterDeliveryEnabled}
                onChange={(e) => setSettings({ ...settings, payAfterDeliveryEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#E23744]"
              />
            </label>
          </div>
        </div>

        {/* Pricing & Payout Rates */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 space-y-4 shadow-subtle">
          <h3 className="font-display font-bold text-base text-[#222222]">Pricing & Partner Payout Rates</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                Default Student Delivery Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                value={settings.defaultDeliveryFee}
                onChange={(e) => setSettings({ ...settings, defaultDeliveryFee: Number(e.target.value) })}
                className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-sm text-[#222222] font-mono outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                Default Partner Payout per Delivery (₹)
              </label>
              <input
                type="number"
                min="0"
                value={settings.defaultPartnerPayout}
                onChange={(e) => setSettings({ ...settings, defaultPartnerPayout: Number(e.target.value) })}
                className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-sm text-[#222222] font-mono outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                Max Pay-After-Delivery Limit (₹)
              </label>
              <input
                type="number"
                min="50"
                value={settings.maxPayAfterDeliveryOrderValue}
                onChange={(e) => setSettings({ ...settings, maxPayAfterDeliveryOrderValue: Number(e.target.value) })}
                className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-sm text-[#222222] font-mono outline-none"
              />
            </div>
          </div>
        </div>

        {/* Allocation Engine Timers */}
        <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-3xl p-6 space-y-4 shadow-subtle">
          <h3 className="font-display font-bold text-base text-[#222222]">Smart Allocation Countdown Windows</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                Primary Block Window (Seconds)
              </label>
              <input
                type="number"
                min="5"
                max="60"
                value={settings.primaryAcceptanceWindowSeconds}
                onChange={(e) => setSettings({ ...settings, primaryAcceptanceWindowSeconds: Number(e.target.value) })}
                className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-sm text-[#222222] font-mono outline-none"
              />
              <span className="text-[10px] text-[#6A6A6A] mt-1 block">Default: 15s</span>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                Hostel Fallback Window (Seconds)
              </label>
              <input
                type="number"
                min="10"
                max="120"
                value={settings.fallbackAcceptanceWindowSeconds}
                onChange={(e) => setSettings({ ...settings, fallbackAcceptanceWindowSeconds: Number(e.target.value) })}
                className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-sm text-[#222222] font-mono outline-none"
              />
              <span className="text-[10px] text-[#6A6A6A] mt-1 block">Default: 30s</span>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#6A6A6A] mb-2 tracking-wider">
                Max Concurrent Orders per Partner
              </label>
              <input
                type="number"
                min="1"
                max="5"
                value={settings.maxActiveOrdersPerPartner}
                onChange={(e) => setSettings({ ...settings, maxActiveOrdersPerPartner: Number(e.target.value) })}
                className="w-full bg-[#F7F7F7] border border-[#EBEBEB] focus:border-[#E23744] rounded-xl px-4 py-2.5 text-sm text-[#222222] font-mono outline-none"
              />
              <span className="text-[10px] text-[#6A6A6A] mt-1 block">Default: 2 orders</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default MMSettingsView;
