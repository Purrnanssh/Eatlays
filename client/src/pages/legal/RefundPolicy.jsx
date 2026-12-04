import LegalLayout from '../../components/legal/LegalLayout';
import InfoNotice from '../../components/legal/InfoNotice';
import { RefreshCw, AlertCircle, CheckCircle2, ShieldCheck, Wallet, DollarSign } from 'lucide-react';

const RefundPolicy = () => {
  const tableOfContents = [
    { id: 'test-transactions', title: '1. Test Payment Mode Status' },
    { id: 'cash-transactions', title: '2. Cash on Pickup Handling' },
    { id: 'cancelled-orders', title: '3. Cancelled Pre-Orders' },
    { id: 'rejected-orders', title: '4. Rejected / Unavailable Orders' },
    { id: 'duplicate-failed', title: '5. Duplicate & Failed Orders' },
    { id: 'responsibility', title: '6. Operational Responsibility' },
    { id: 'future-commercial', title: '7. Future Commercial Framework' },
    { id: 'contact', title: '8. Payment Discrepancy Inquiries' },
  ];

  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      subtitle="Policy governing simulated prototype transactions, counter cash payments, and order cancellations."
      lastUpdated="November 2026"
      version="v1.0-draft"
      tableOfContents={tableOfContents}
    >
      {/* Notice regarding test mode */}
      <InfoNotice type="draft" title="Prototype Test Mode – No Real Financial Transactions">
        <p>
          <strong>Notice:</strong> In the current EatLays prototype, digital payment flows are operated in <strong>test and simulation mode only</strong> (e.g., <code className="text-[#E23744]">DEMO_UPI</code>). 
          No real monetary deductions are made from your bank account or digital wallet. 
          No real financial refunds are applicable or processable for simulated digital transactions.
        </p>
      </InfoNotice>

      {/* 1. Test Payment Mode Status */}
      <section id="test-transactions" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">01.</span> Test Mode & Simulated Transactions
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          The EatLays application currently integrates a prototype payment simulator. When you select <strong>Student UPI</strong> during checkout:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1.5 pl-2">
          <li>The transaction is simulated locally by the application interface to test kitchen token issuance and ticket flow.</li>
          <li>No connection is established with any commercial payment aggregator, payment gateway (e.g. Razorpay, Paytm, Cashfree), or banking institution.</li>
          <li>Zero actual currency is debited from your bank account or payment app.</li>
        </ul>
      </section>

      {/* 2. Cash on Pickup Handling */}
      <section id="cash-transactions" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">02.</span> Cash on Pickup Transactions
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          If you select <strong>Cash on Counter Pickup</strong>, actual cash is handed over directly to the canteen cashier at the physical outlet counter when collecting your food.
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>Cash transactions are strictly between the diner and the canteen vendor.</li>
          <li>Any cash refund or price discrepancy must be settled directly at the counter with the cashier before taking possession of the food.</li>
        </ul>
      </section>

      {/* 3. Cancelled Pre-Orders */}
      <section id="cancelled-orders" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">03.</span> Cancelled Pre-Orders
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Pre-orders may be cancelled by the student only while the order status remains <strong className="text-[#E23744]">PENDING</strong> before kitchen preparation starts.
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>For cancelled test UPI orders, the virtual ticket is voided with zero financial consequence.</li>
          <li>For Cash on Pickup orders, the student is under no obligation to pay once successfully cancelled before preparation commences.</li>
          <li>Once the kitchen marks the order as <strong className="text-[#222222]">PREPARING</strong>, cancellation cannot be processed because ingredients have been prepared.</li>
        </ul>
      </section>

      {/* 4. Rejected & Vendor-Unavailable Items */}
      <section id="rejected-orders" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">04.</span> Rejected Orders & Unavailable Items
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          If a canteen counter runs out of stock or is unable to prepare an order, the kitchen staff will reject the order ticket on their live dashboard. 
          The order status updates immediately to <strong className="text-[#E23744]">REJECTED</strong>.
        </p>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Because test payments do not debit real money, no refund processing is triggered. If cash was already tendered in person, the cashier is required to immediately return the cash amount to the student.
        </p>
      </section>

      {/* 5. Duplicate & Failed Orders */}
      <section id="duplicate-failed" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">05.</span> Duplicate & Failed Orders
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          If a network glitch results in duplicate test tickets, students can discard the duplicate ticket number and collect only the intended single order.
        </p>
      </section>

      {/* 6. Operational Responsibility */}
      <section id="responsibility" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">06.</span> Operational Responsibility
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          EatLays prototype operators do not collect, hold, or escrow diner funds. The campus canteen kiosks operate as independent entities. Any physical disputes regarding meal portions, taste, or physical cash exchange reside with the respective canteen management.
        </p>
      </section>

      {/* 7. Future Commercial Framework */}
      <section id="future-commercial" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">07.</span> Future Commercial Launch Framework
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          Prior to any future commercial launch where actual payments are integrated:
        </p>
        <ul className="list-disc list-inside text-xs sm:text-sm text-[#6A6A6A] space-y-1 pl-2">
          <li>A registered legal entity and merchant agreement with an RBI-authorized Payment Aggregator will be established.</li>
          <li>A formal refund turnaround timeline (e.g. 5–7 banking days via original payment method) will be published.</li>
          <li>Automated refund reconciliation APIs will be implemented for failed or rejected transactions.</li>
        </ul>
      </section>

      {/* 8. Contact */}
      <section id="contact" className="space-y-3">
        <h2 className="font-display font-black text-xl sm:text-2xl text-[#222222] flex items-center gap-2">
          <span className="text-[#E23744]">08.</span> Inquiries Regarding Orders
        </h2>
        <p className="text-sm text-[#6A6A6A] leading-relaxed">
          If you have questions regarding an order status or prototype testing issue, please contact:
        </p>
        <div className="p-4 bg-[#F7F7F7] rounded-2xl border border-[#EBEBEB] text-xs space-y-1.5 max-w-md">
          <p className="font-bold text-[#222222]">EatLays Prototype Coordinator</p>
          <p className="text-[#6A6A6A]">Campus Support: <span className="text-[#E23744] font-mono">[contact@eatlays.campus]</span></p>
        </div>
      </section>
    </LegalLayout>
  );
};

export default RefundPolicy;

