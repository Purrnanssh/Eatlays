import LegalLayout from '../../components/legal/LegalLayout';
import InfoNotice from '../../components/legal/InfoNotice';
import { FileText, AlertTriangle, CheckCircle, ShieldX, Clock, Users, Coffee } from 'lucide-react';

const TermsOfService = () => {
  const tableOfContents = [
    { id: 'prototype-scope', title: '1. Prototype Status & Scope' },
    { id: 'eligibility', title: '2. User Eligibility & Accounts' },
    { id: 'ordering-functionality', title: '3. Campus Ordering Mechanics' },
    { id: 'menu-pricing', title: '4. Menu & Pricing Accuracy' },
    { id: 'order-lifecycle', title: '5. Order Placement & Prep' },
    { id: 'cancellation', title: '6. Order Cancellation Policy' },
    { id: 'vendor-obligations', title: '7. Canteen Vendor Roles' },
    { id: 'platform-role', title: '8. Platform Facilitation Role' },
    { id: 'prohibited-conduct', title: '9. Prohibited Activities' },
    { id: 'intellectual-property', title: '10. Intellectual Property' },
    { id: 'availability', title: '11. Service Availability' },
    { id: 'liability', title: '12. Limitation of Liability' },
    { id: 'amendments', title: '13. Modifications to Terms' },
    { id: 'contact', title: '14. Contact & Inquiries' },
  ];

  return (
    <LegalLayout
      title="Terms & Conditions"
      subtitle="Operating rules, campus user responsibilities, and prototype conditions governing the EatLays platform."
      lastUpdated="November 2026"
      version="v1.0-draft"
      tableOfContents={tableOfContents}
    >
      {/* Draft Notice */}
      <InfoNotice type="draft" title="Working Draft for Campus Prototype Testing">
        <p>
          These Terms and Conditions constitute a working pre-launch agreement between participating campus users and the EatLays prototype development team. 
          By registering an account or initiating an order, you agree to these operational terms.
        </p>
      </InfoNotice>

      {/* 1. Prototype Status */}
      <section id="prototype-scope" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">01.</span> Prototype Status & Educational Scope
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          <strong>EatLays is a non-commercial prototype system.</strong> It is not incorporated as a commercial business entity, private limited company, or partnership under Indian corporate statutes. 
          The platform operates on campus grounds to test the technical feasibility of real-time queue synchronization, kitchen ticketing, and counter-pickup token PIN validation.
        </p>
      </section>

      {/* 2. Eligibility & Account Security */}
      <section id="eligibility" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">02.</span> Eligibility & Account Security
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Access to EatLays is primarily intended for students, faculty members, staff, and authorized campus visitors. When creating an account:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1.5 pl-2">
          <li>You agree to provide true, accurate, and current information, including your valid student registration number or faculty UID.</li>
          <li>You are solely responsible for maintaining the confidentiality of your login credentials and password.</li>
          <li>You must promptly notify the prototype coordinator of any unauthorized access to your account.</li>
        </ul>
      </section>

      {/* 3. Campus Ordering Mechanics */}
      <section id="ordering-functionality" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">03.</span> Campus Food Pre-Ordering Mechanics
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          EatLays allows users to browse menus from participating campus canteens and pre-order meals to minimize waiting times during class intervals. 
          Upon order confirmation, the platform generates a unique 4-digit pickup token PIN and order ticket (e.g. <code className="text-[#E23744]">EL-4089</code>).
        </p>
        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] text-xs text-[#6A6A6A]">
          <strong className="text-[#E23744] block mb-1">Counter Pickup Requirement:</strong>
          EatLays is strictly a counter pre-order and queue pickup system. We do not provide hostel doorstep delivery. Users must collect prepared meals directly at the respective campus outlet counter upon status displaying "READY".
        </div>
      </section>

      {/* 4. Menu & Pricing Accuracy */}
      <section id="menu-pricing" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">04.</span> Menu Items & Pricing Accuracy
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Menu items, prices, dietary classifications (e.g., vegetarian, non-vegetarian), and item availability are set based on canteen partner data. While we strive to maintain accurate live stock states:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>Ingredients may become temporarily exhausted during peak lunch and break hours.</li>
          <li>Canteen staff retain the operational discretion to mark items unavailable or substitute equivalent items with student consent.</li>
          <li>EatLays charges <strong>₹0.00 service fee</strong> and zero platform surcharge during the prototype phase.</li>
        </ul>
      </section>

      {/* 5. Order Placement & Prep */}
      <section id="order-lifecycle" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">05.</span> Order Placement, Acceptance & Preparation
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          When an order is submitted:
        </p>
        <ol className="list-decimal list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1.5 pl-2">
          <li>The order status is set to <strong className="text-[#E23744]">PENDING / PLACED</strong> and dispatched to the canteen kitchen dashboard.</li>
          <li>The kitchen acknowledges the order and transitions status to <strong className="text-[#222222]">PREPARING / COOKING</strong>.</li>
          <li>When meal preparation is complete, status updates to <strong className="text-[#E23744]">READY FOR PICKUP</strong>.</li>
          <li>Students present their 4-digit token PIN at the outlet counter to claim the order.</li>
        </ol>
      </section>

      {/* 6. Order Cancellation */}
      <section id="cancellation" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">06.</span> Order Cancellation Policy
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Because campus canteen meals are freshly prepared upon receipt:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>Orders can be cancelled by the student only while the status is still marked <strong className="text-[#E23744]">PENDING</strong> before kitchen preparation starts.</li>
          <li>Once the kitchen marks the ticket as <strong className="text-[#222222]">PREPARING</strong>, cancellation is no longer feasible as ingredients are already dedicated.</li>
          <li>If an outlet is unable to prepare an item due to inventory shortage, the vendor will reject the order ticket with notification.</li>
        </ul>
      </section>

      {/* 7. Vendor Obligations */}
      <section id="vendor-info" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">07.</span> Canteen Vendor Responsibilities
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Participating campus food vendors are independently operated campus establishments. The canteen vendor is solely responsible for:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>Food quality, hygiene, FSSAI regulatory compliance, and proper packaging.</li>
          <li>Accurate allergen labeling and ingredient handling.</li>
          <li>Honoring generated pickup token PINs presented by students at the counter.</li>
        </ul>
      </section>

      {/* 8. Platform Role */}
      <section id="platform-role" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">08.</span> Platform Facilitation Role
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          EatLays functions strictly as a software communication intermediary connecting campus diners with canteen counters. EatLays does not prepare, handle, cook, or package any food items.
        </p>
      </section>

      {/* 9. Prohibited Conduct */}
      <section id="prohibited-conduct" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">09.</span> Prohibited Activities & Platform Misuse
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Users agree not to engage in any of the following prohibited behaviors:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>Placing fraudulent or fake pre-orders with no intent to collect at the counter.</li>
          <li>Attempting to bypass access controls or escalate user privileges to vendor or admin roles.</li>
          <li>Attempting to flood, stress-test, or disrupt backend APIs or kitchen display panels.</li>
          <li>Using another student's university registration number or account without permission.</li>
        </ul>
      </section>

      {/* 10. Intellectual Property */}
      <section id="intellectual-property" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">10.</span> Intellectual Property
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          The EatLays software interface, brand design, neo-lime visual theme, logo graphics, and queue management architecture are the intellectual creations of the project creators and protected by applicable copyright principles.
        </p>
      </section>

      {/* 11. Service Availability */}
      <section id="availability" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">11.</span> Service Availability & Prototype Uptime
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          As an active development prototype, EatLays is provided on an "as-is" and "as-available" basis. Temporary downtime, maintenance windows, and feature modifications may occur without prior notice during campus testing cycles.
        </p>
      </section>

      {/* 12. Limitation of Liability */}
      <section id="liability" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">12.</span> Limitation of Liability
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          To the maximum extent permitted under applicable law, the EatLays prototype creators and student coordinators shall not be liable for any indirect, incidental, or consequential damages resulting from food quality issues, vendor order rejections, canteen delays, or prototype software interruptions.
        </p>
      </section>

      {/* 13. Amendments */}
      <section id="amendments" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">13.</span> Changes & Amendments to Terms
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          We may update these terms as prototype features develop. Continued usage of the EatLays platform following an update constitutes acceptance of the modified terms.
        </p>
      </section>

      {/* 14. Contact */}
      <section id="contact" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">14.</span> Contact & Grievance Process
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          For inquiries or feedback regarding these terms, reach out to the project coordinator:
        </p>
        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] text-xs space-y-1.5 max-w-md">
          <p className="font-bold text-[#222222]">EatLays Campus Prototype Initiative</p>
          <p className="text-[#6A6A6A]">Contact Representative: <span className="text-[#E23744] font-mono">[Campus Dining Project Coordinator]</span></p>
          <p className="text-[#6A6A6A]">Email: <span className="text-[#E23744] font-mono">[contact@eatlays.campus]</span></p>
        </div>
      </section>
    </LegalLayout>
  );
};

export default TermsOfService;

