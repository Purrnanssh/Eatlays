import LegalLayout from '../../components/legal/LegalLayout';
import InfoNotice from '../../components/legal/InfoNotice';
import { Shield, Lock, Eye, Database, Server, RefreshCw, Trash2, Mail } from 'lucide-react';

const PrivacyPolicy = () => {
  const tableOfContents = [
    { id: 'introduction', title: '1. What EatLays Is' },
    { id: 'data-collected', title: '2. Personal Information Collected' },
    { id: 'auth-info', title: '3. Authentication & Account Data' },
    { id: 'order-info', title: '4. Food-Ordering & Order History' },
    { id: 'vendor-info', title: '5. Canteen Vendor Information' },
    { id: 'technical-info', title: '6. Technical Logs & Device Data' },
    { id: 'purpose', title: '7. Why We Process Information' },
    { id: 'storage', title: '8. How Information Is Stored' },
    { id: 'third-parties', title: '9. Third-Party Service Providers' },
    { id: 'data-sharing', title: '10. Data Sharing & Disclosure' },
    { id: 'retention', title: '11. Data Retention Periods' },
    { id: 'user-rights', title: '12. Account Deletion & Rights' },
    { id: 'security', title: '13. Security Safeguards' },
    { id: 'contact', title: '14. Contact & Grievance Process' },
  ];

  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle="How EatLays collects, uses, stores, and protects personal data in our campus food pre-order prototype testbed."
      lastUpdated="November 2026"
      version="v1.0-draft"
      tableOfContents={tableOfContents}
    >
      {/* Draft Disclaimer Notice */}
      <InfoNotice type="draft" title="Pre-Launch Working Draft (DPDP Act 2023 Principles)">
        <p>
          This document is a pre-launch working draft prepared with the core principles of India's <strong>Digital Personal Data Protection Act, 2023 (DPDP Act 2023)</strong> in mind. 
          EatLays does <strong>not</strong> claim to be formally certified or certified compliant under any statutory authority at this prototype stage. 
          Please review these terms before registering or utilizing the prototype.
        </p>
      </InfoNotice>

      {/* 1. What EatLays Is */}
      <section id="introduction" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">01.</span> What EatLays Is
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          <strong>EatLays</strong> is an independent campus food pre-ordering and queue reduction prototype developed to facilitate streamlined meal ordering between campus students, faculty, visitors, and participating university canteen food counters (currently tested at Lovely Professional University, Punjab).
        </p>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          EatLays operates strictly as an academic and technological prototype. It is not incorporated as a legal company, startup, or partnership entity. Participating canteen outlets engage informally to test queue synchronization and meal preparation notifications.
        </p>
      </section>

      {/* 2. Personal Information Collected */}
      <section id="data-collected" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">02.</span> Personal Information Collected
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          We strictly practice data minimization, collecting only information necessary to deliver pre-order tickets, personalize meals, and verify campus identity at counter pickup:
        </p>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#6A6A6A] pt-2">
          <li className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#222222] block mb-1">Identity & Contact:</strong>
            Full Name, Email Address, and Mobile/Campus affiliation.
          </li>
          <li className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#222222] block mb-1">Campus Credentials:</strong>
            Student Registration Number (for students) or Teacher UID (for faculty), and College/University name.
          </li>
          <li className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#222222] block mb-1">Demographics & Academic:</strong>
            Age, Gender, and Academic Department (used for campus analytics and customized recommendations).
          </li>
          <li className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#222222] block mb-1">Optional Visual & Preferences:</strong>
            Profile photo (optional, stored on server disk), favorite dishes, and favorite canteen kiosks.
          </li>
        </ul>
      </section>

      {/* 3. Authentication & Account Data */}
      <section id="auth-info" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">03.</span> Authentication & Account Data
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Passwords are never stored in plaintext. Passwords are cryptographically salted and hashed using <strong>bcrypt</strong> (10 salt rounds) before persistence in the database.
        </p>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Active sessions are authenticated via industry-standard JSON Web Tokens (JWT). The JWT is stored on the client side in browser HTML5 <code className="text-[#E23744] bg-[#F7F7F7] px-1.5 py-0.5 rounded text-xs">localStorage</code> and transmitted via the standard HTTP Authorization header.
        </p>
      </section>

      {/* 4. Food-Ordering & Order History */}
      <section id="order-info" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">04.</span> Food-Ordering & Order History
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          When placing a pre-order, EatLays logs:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1.5 pl-2">
          <li>Selected menu items, item variants, pricing, and quantities.</li>
          <li>Selected dining type: <em>Counter Takeaway</em> (takeout box) or <em>Dine In</em> (canteen tray).</li>
          <li>Timestamp of order placement, kitchen acceptance, cooking start, and completion.</li>
          <li>A 4-digit pickup token PIN and unique alphanumeric order number (e.g., <code className="text-[#E23744]">EL-1042</code>) displayed to canteen staff to verify collection.</li>
          <li>Payment mode selected (simulated test UPI or Cash on Pickup).</li>
        </ul>
      </section>

      {/* 5. Canteen Vendor Information */}
      <section id="vendor-info" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">05.</span> Canteen Vendor Information
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          For participating canteen food outlets, EatLays maintains operational records including kiosk names, descriptions, affiliated food court locations, active menu item inventories, item availability flags, and kitchen preparation queue throughput times.
        </p>
      </section>

      {/* 6. Technical Information & Server Logs */}
      <section id="technical-info" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">06.</span> Technical Information & Server Logs
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Standard Node.js / Express server logs temporarily capture network metadata including:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>Client IP address (used for rate limiting, DDoS defense, and consent verification timestamps).</li>
          <li>Browser User-Agent header (for diagnostic rendering compatibility).</li>
          <li>Endpoint request routes and HTTP response status codes.</li>
        </ul>
      </section>

      {/* 7. Why We Process Information */}
      <section id="purpose" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">07.</span> Why We Process Information (Purpose Limitation)
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          We process personal data solely for defined and transparent purposes:
        </p>
        <div className="space-y-2 text-xs sm:text-sm text-[#6A6A6A]">
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744]">Core Order Fulfillment:</strong> Transmitting order details and pickup PINs to the respective canteen kiosk so cooks can prepare meals in sequence before student arrival.
          </div>
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744]">Account Management & Security:</strong> Authenticating students, maintaining account security, and preventing duplicate registrations.
          </div>
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744]">Optional Meal Preferences:</strong> Recommending favorite canteen dishes when opted-in by the user.
          </div>
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744]">Optional Marketing Announcements:</strong> Sending campus food discount notifications only if the user has explicitly provided optional marketing consent.
          </div>
        </div>
      </section>

      {/* 8. How Information Is Stored */}
      <section id="storage" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">08.</span> How Information Is Stored
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          All structured data (user records, orders, menus, consent history) is hosted on <strong>MongoDB Atlas</strong> cloud database clusters with encryption in transit (TLS 1.3) and encryption at rest. Uploaded profile photos are stored directly on the application host storage directory (<code className="text-[#E23744]">/public/uploads/profiles/</code>).
        </p>
      </section>

      {/* 9. Third-Party Service Providers */}
      <section id="third-parties" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">09.</span> Third-Party Service Providers
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          We maintain an inventory of actual external dependencies:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1.5 pl-2">
          <li><strong>MongoDB Atlas:</strong> Managed cloud database infrastructure provider.</li>
          <li><strong>Google Fonts CDN:</strong> Serves standard UI typography (Inter and Manrope) directly to client browsers.</li>
          <li><strong>External Ad Networks & Trackers:</strong> <em>NONE.</em> EatLays contains zero ad pixels, tracking beacons, or cross-site tracking scripts.</li>
          <li><strong>Payment Processors:</strong> <em>NONE AT PROTOTYPE STAGE.</em> In-app payments are simulated; no banking credentials or card details are processed.</li>
        </ul>
      </section>

      {/* 10. Data Sharing & Disclosure */}
      <section id="data-sharing" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">10.</span> Data Sharing & Disclosure
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          We do <strong>not</strong> sell, rent, or trade your personal data. Personal data is shared strictly under the following circumstances:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li><strong>Participating Food Kiosks:</strong> The specific outlet preparing your meal receives your student name, order items, and pickup PIN on their live kitchen dashboard.</li>
          <li><strong>Campus Administrative Review:</strong> Aggregated, anonymized order flow volume may be reviewed by campus management to optimize dining hours.</li>
          <li><strong>Legal Requirement:</strong> If required by Indian law enforcement or official university safety investigations.</li>
        </ul>
      </section>

      {/* 11. Data Retention Periods */}
      <section id="retention" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">11.</span> Data Retention Periods
        </h2>
        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left border border-[#EBEBEB] rounded-xl overflow-hidden">
            <thead className="bg-[#F7F7F7] text-[#E23744]">
              <tr>
                <th className="p-3 border-b border-[#EBEBEB]">Data Category</th>
                <th className="p-3 border-b border-[#EBEBEB]">Retention Term</th>
                <th className="p-3 border-b border-[#EBEBEB]">Action upon Expiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB] text-[#6A6A6A]">
              <tr>
                <td className="p-3 font-semibold text-[#222222]">User Account Credentials</td>
                <td className="p-3">Active life of account</td>
                <td className="p-3">Permanently erased upon account closure</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[#222222]">Canteen Orders</td>
                <td className="p-3">90 days active retention</td>
                <td className="p-3">Anonymized for historical canteen statistics</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-[#222222]">Legal Consent Audit Records</td>
                <td className="p-3">3 years</td>
                <td className="p-3">Purged from audit logs</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 12. Account Deletion & Rights */}
      <section id="user-rights" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">12.</span> Account Deletion & Data Rights (DPDP Act 2023)
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          In alignment with personal data protection principles, users are equipped with self-service technical tools:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#6A6A6A]">
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744] block mb-1">Right to Withdraw Marketing Consent:</strong>
            You can toggle optional marketing communications off at any time in your <code className="text-[#E23744]">/profile</code>.
          </div>
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744] block mb-1">Right to Access / Data Export:</strong>
            You can download a full JSON copy of all personal profile and order records from the Privacy section in your Profile.
          </div>
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744] block mb-1">Right to Rectification:</strong>
            You can update your personal name, age, gender, and academic details directly within the Profile screen.
          </div>
          <div className="p-3 bg-[#F7F7F7] rounded-xl border border-[#EBEBEB]">
            <strong className="text-[#E23744] block mb-1">Right to Erasure:</strong>
            Submit an account deletion request via the Profile privacy tools to trigger complete scrubbing of personal credentials.
          </div>
        </div>
      </section>

      {/* 13. Security Safeguards */}
      <section id="security" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">13.</span> Security Safeguards
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          We implement technical safeguards including bcrypt password hashing, scoped JWT token authorization, parameterized Mongoose queries to prevent NoSQL injection, and endpoint request payload sanitization.
        </p>
      </section>

      {/* 14. Contact & Grievance Process */}
      <section id="contact" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">14.</span> Privacy Contact & Grievance Mechanism
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          For privacy inquiries, data subject requests, or technical concerns regarding this prototype, contact the designated project coordinator:
        </p>
        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] text-xs space-y-1.5 max-w-md">
          <p className="font-bold text-[#222222]">EatLays Campus Prototype Initiative</p>
          <p className="text-[#6A6A6A]">Project Lead / Privacy Coordinator: <span className="text-[#E23744] font-mono">[Campus Dining Project Coordinator]</span></p>
          <p className="text-[#6A6A6A]">Contact Email: <span className="text-[#E23744] font-mono">[privacy@eatlays.campus]</span></p>
          <p className="text-[#6A6A6A] text-[11px] pt-1">Response window: Within 72 campus business hours during prototype evaluation.</p>
        </div>
      </section>
    </LegalLayout>
  );
};

export default PrivacyPolicy;

