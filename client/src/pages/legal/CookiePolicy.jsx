import LegalLayout from '../../components/legal/LegalLayout';
import InfoNotice from '../../components/legal/InfoNotice';
import { Cookie, Database, ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';

const CookiePolicy = () => {
  const tableOfContents = [
    { id: 'storage-overview', title: '1. Client-Side Storage Overview' },
    { id: 'essential-storage', title: '2. Strictly Essential Storage' },
    { id: 'functional-storage', title: '3. Functional Preferences' },
    { id: 'analytics-status', title: '4. Analytics & Tracking Cookies' },
    { id: 'third-parties', title: '5. Third-Party Cookies' },
    { id: 'management', title: '6. Managing Browser Storage' },
    { id: 'contact', title: '7. Inquiries' },
  ];

  return (
    <LegalLayout
      title="Cookie & Local Storage Policy"
      subtitle="How EatLays utilizes browser HTML5 local storage and handles cookies in the campus prototype."
      lastUpdated="November 2026"
      version="v1.0-draft"
      tableOfContents={tableOfContents}
    >
      {/* Draft Disclaimer */}
      <InfoNotice type="draft" title="Working Draft for Campus Prototype Testing">
        <p>
          This policy accurately documents the client-side storage technologies utilized by EatLays. 
          EatLays uses <strong>HTML5 LocalStorage</strong> for core functionality and does <strong>not</strong> employ tracking or advertising cookies.
        </p>
      </InfoNotice>

      {/* 1. Storage Overview */}
      <section id="storage-overview" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">01.</span> Client-Side Storage Overview
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Unlike traditional websites that use HTTP tracking cookies, EatLays relies primarily on standard browser <strong>HTML5 Web Storage (localStorage)</strong>. 
          This storage resides securely on your personal browser and is used exclusively for active session management and food tray persistence.
        </p>
      </section>

      {/* 2. Strictly Essential Storage */}
      <section id="essential-storage" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">02.</span> Strictly Essential Storage Keys
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          The following storage items are strictly necessary for the application to function. Because they are essential to provide the service requested, they do not require consent under privacy regulations:
        </p>
        
        <div className="overflow-x-auto text-xs pt-2">
          <table className="w-full text-left border border-[#EBEBEB] rounded-xl overflow-hidden">
            <thead className="bg-[#F7F7F7] text-[#E23744]">
              <tr>
                <th className="p-3 border-b border-[#EBEBEB]">Storage Key</th>
                <th className="p-3 border-b border-[#EBEBEB]">Type</th>
                <th className="p-3 border-b border-[#EBEBEB]">Purpose</th>
                <th className="p-3 border-b border-[#EBEBEB]">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB] text-[#6A6A6A]">
              <tr>
                <td className="p-3 font-mono text-[#222222]">eatlays_token</td>
                <td className="p-3">localStorage</td>
                <td className="p-3">Stores encrypted JWT session token to keep you authenticated across page refreshes.</td>
                <td className="p-3">Until sign-out or 30 days</td>
              </tr>
              <tr>
                <td className="p-3 font-mono text-[#222222]">eatlays_cart</td>
                <td className="p-3">localStorage</td>
                <td className="p-3">Persists selected meal items in your food tray while you navigate between campus outlets.</td>
                <td className="p-3">Until checkout or cleared</td>
              </tr>
              <tr>
                <td className="p-3 font-mono text-[#222222]">eatlays_demo_user</td>
                <td className="p-3">localStorage</td>
                <td className="p-3">Optimistic profile hydration cache ensuring responsive offline UI loading.</td>
                <td className="p-3">Until sign-out</td>
              </tr>
              <tr>
                <td className="p-3 font-mono text-[#222222]">eatlays_demo_orders</td>
                <td className="p-3">localStorage</td>
                <td className="p-3">Caches test order tickets locally in prototype simulation mode.</td>
                <td className="p-3">Persistent locally</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Functional Preferences */}
      <section id="functional-storage" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">03.</span> Functional Preferences
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Functional preferences, such as your academic department or favorite canteen snacks, are stored securely in your user account record within the database, rather than client-side tracking cookies.
        </p>
      </section>

      {/* 4. Analytics & Tracking Cookies */}
      <section id="analytics-status" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">04.</span> Analytics & Advertising Trackers Status
        </h2>
        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#FFE1E4] text-xs sm:text-sm text-[#6A6A6A] space-y-2">
          <div className="flex items-center gap-2 text-[#E23744] font-bold">
            <CheckCircle2 className="w-5 h-5 text-[#E23744]" /> Zero Third-Party Analytics or Tracking Cookies
          </div>
          <p>
            EatLays does <strong>not</strong> use Google Analytics, Meta Pixel, Hotjar, Mixpanel, or any behavioral tracking cookies. We do not track your browsing habits across different websites or sell behavioral metrics to third-party data brokers.
          </p>
        </div>
      </section>

      {/* 5. Third-Party Cookies */}
      <section id="third-parties" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">05.</span> Third-Party Cookies
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          No external ad networks, tracking networks, or third-party advertising cookies are embedded into the EatLays prototype. The only external resource loaded is Google Fonts (<code className="text-[#E23744]">Inter</code> and <code className="text-[#E23744]">Manrope</code>), which does not set persistent client cookies on the EatLays domain.
        </p>
      </section>

      {/* 6. Managing Browser Storage */}
      <section id="management" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">06.</span> How You Can Manage Browser Storage
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          You have full control over client-side storage:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1.5 pl-2">
          <li><strong>Signing Out:</strong> Clicking "Sign Out" in the EatLays navigation immediately deletes your authentication token and cached user data from <code className="text-[#E23744]">localStorage</code>.</li>
          <li><strong>Browser Clearing:</strong> You can clear your browser cookies and site storage at any time via your browser settings (Chrome: Settings → Privacy and Security → Delete Browsing Data). Note that clearing storage will sign you out and empty your active cart.</li>
        </ul>
      </section>

      {/* 7. Contact */}
      <section id="contact" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">07.</span> Contact Regarding Storage Practices
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          If you have questions regarding client-side storage or data safety, please contact:
        </p>
        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] text-xs space-y-1.5 max-w-md">
          <p className="font-bold text-[#222222]">EatLays Technical Prototype Team</p>
          <p className="text-[#6A6A6A]">Contact Email: <span className="text-[#E23744] font-mono">[privacy@eatlays.campus]</span></p>
        </div>
      </section>
    </LegalLayout>
  );
};

export default CookiePolicy;

