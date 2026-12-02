import { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  ShieldAlert,
  Smartphone,
  CreditCard,
  CheckCircle2,
  XCircle,
  RotateCw,
  X,
} from 'lucide-react';

const UnifiedDemoPaymentModal = ({
  isOpen,
  module, // 'SKIP_THE_QUEUE' | 'MINUTE_MAN'
  orderId,
  orderNumber,
  method = 'DEMO_UPI', // 'DEMO_UPI' | 'DEMO_CARD'
  subtotalLabel,
  feeLabel = '₹0.00',
  totalLabel,
  items = [],
  onSuccess,
  onQuickUpiConfirm,
  onClose,
}) => {
  const [selectedMethod, setSelectedMethod] = useState(
    method === 'DEMO_CARD' ? 'DEMO_CARD' : 'DEMO_UPI'
  );
  const [processing, setProcessing] = useState(false);
  const [failureMessage, setFailureMessage] = useState('');
  const [resultRef, setResultRef] = useState('');

  if (!isOpen || !orderId) return null;

  const activeMethod = method === 'DEMO_CARD' || method === 'DEMO_UPI' ? method : selectedMethod;

  const executeSimulation = async (simulateOutcome) => {
    setProcessing(true);
    setFailureMessage('');
    try {
      const token = localStorage.getItem('eatlays_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const { data } = await axios.post(
        '/api/payments/demo/process',
        {
          module,
          orderId,
          method: activeMethod,
          simulateOutcome,
          idempotencyKey: `ui_demo_${module}_${orderId}_${Date.now()}`,
        },
        { headers }
      );

      setResultRef(data.reference || 'SIMULATED-PAID');
      toast.success('Demo payment confirmed — no real money was charged!');
      if (onSuccess) {
        await onSuccess(data);
      }
    } catch (err) {
      const errData = err?.response?.data;
      const msg =
        errData?.message ||
        'Simulated payment failure occurred. No charge occurred — click Retry to try again.';
      setFailureMessage(msg);
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#101710] border-2 border-[#8FFF00]/50 rounded-3xl w-full max-w-md p-6 space-y-5 shadow-[0_0_40px_rgba(143,255,0,0.18)] text-[#F5F7F2]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFB547]/15 border border-[#FFB547]/40 text-[#FFB547] text-[10px] font-black uppercase tracking-wider">
              <ShieldAlert className="w-3 h-3" /> DEMO
            </span>
            <h3 className="font-display font-black text-xl mt-2">
              Simulated Demo Payment
            </h3>
            <p className="text-[11px] font-bold text-[#FFB547] mt-0.5">
              DEMO PAYMENT — NO REAL MONEY WILL BE CHARGED
            </p>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              className="p-1.5 rounded-lg text-[#929B90] hover:text-[#F5F7F2] hover:bg-[#151F15]"
              aria-label="Close demo payment modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Method indicator */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            disabled={processing}
            onClick={() => setSelectedMethod('DEMO_UPI')}
            className={`p-3 rounded-xl border flex items-center gap-2 font-bold ${
              activeMethod === 'DEMO_UPI'
                ? 'bg-[#151F15] border-[#8FFF00] text-[#8FFF00]'
                : 'bg-[#0B100B] border-[#263323] text-[#929B90]'
            }`}
          >
            <Smartphone className="w-4 h-4" /> Demo UPI
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={() => setSelectedMethod('DEMO_CARD')}
            className={`p-3 rounded-xl border flex items-center gap-2 font-bold ${
              activeMethod === 'DEMO_CARD'
                ? 'bg-[#151F15] border-[#8FFF00] text-[#8FFF00]'
                : 'bg-[#0B100B] border-[#263323] text-[#929B90]'
            }`}
          >
            <CreditCard className="w-4 h-4" /> Demo Card
          </button>
        </div>

        {/* Authoritative Order Summary */}
        <div className="bg-[#151F15] border border-[#263323] rounded-2xl p-4 space-y-2 text-xs">
          <div className="flex justify-between text-[#929B90]">
            <span>Order Reference</span>
            <span className="font-mono font-bold text-[#F5F7F2]">#{orderNumber || orderId.slice(-6)}</span>
          </div>
          {items.length > 0 && (
            <div className="text-[11px] text-[#B1B9AF] border-t border-[#263323] pt-2 max-h-24 overflow-y-auto space-y-1">
              {items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{it.quantity}x {it.name}</span>
                  <span>{it.priceLabel || ''}</span>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-[#263323] pt-2 space-y-1">
            {subtotalLabel && (
              <div className="flex justify-between text-[#B1B9AF]">
                <span>Subtotal</span>
                <span className="font-mono">{subtotalLabel}</span>
              </div>
            )}
            <div className="flex justify-between text-[#B1B9AF]">
              <span>Delivery / Service Fee</span>
              <span className="font-mono">{feeLabel}</span>
            </div>
            <div className="flex justify-between font-black text-sm text-[#8FFF00] pt-1">
              <span>Payable Total</span>
              <span className="font-mono">{totalLabel}</span>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-[#929B90] leading-relaxed">
          Prototype sandbox adapter — does not collect card numbers, CVVs, or UPI PINs. Choose a simulated gateway outcome below:
        </p>

        {failureMessage && (
          <div className="bg-[#FF5555]/10 border border-[#FF5555]/40 rounded-xl p-3 text-xs text-[#FF5555] flex items-start gap-2">
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{failureMessage}</span>
          </div>
        )}

        {resultRef && (
          <div className="bg-[#8FFF00]/10 border border-[#8FFF00]/40 rounded-xl p-3 text-xs text-[#8FFF00] font-mono">
            Confirmed Reference: {resultRef}
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            disabled={processing}
            onClick={() => executeSimulation('SUCCESS')}
            className="btn-lime w-full py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(143,255,0,0.25)] disabled:opacity-50"
          >
            {processing ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" /> Simulating Transaction...
              </>
            ) : failureMessage ? (
              <>
                <RotateCw className="w-4 h-4" /> Retry Demo Payment (Simulate Success)
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Simulate Payment Success ({totalLabel})
              </>
            )}
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => executeSimulation('FAILURE')}
            className="w-full py-2.5 rounded-xl font-bold text-xs border border-[#FF5555]/40 text-[#FF5555] bg-[#151F15] hover:bg-[#FF5555]/10 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <XCircle className="w-4 h-4" /> Simulate Payment Failure
          </button>

          {onQuickUpiConfirm && (
            <button
              type="button"
              disabled={processing}
              onClick={onQuickUpiConfirm}
              className="text-[11px] font-bold text-[#929B90] hover:text-[#8FFF00] underline pt-1"
            >
              Use Direct Instant Demo UPI Confirmation
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default UnifiedDemoPaymentModal;
