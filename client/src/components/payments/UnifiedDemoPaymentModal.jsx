import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { lockScroll } from '../../utils/scrollLock';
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
  module,
  orderId,
  orderNumber,
  method = 'DEMO_UPI',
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

  useEffect(() => {
    if (!isOpen || !orderId) return undefined;
    const unlock = lockScroll();
    return () => unlock();
  }, [isOpen, orderId]);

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
      toast.success('Demo payment confirmed — no real money was charged');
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

  return createPortal(
    <div className="fixed inset-0 z-[80] bg-[#222222]/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true">
      <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-t-[28px] sm:rounded-[24px] w-full sm:max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain p-5 sm:p-7 safe-pb space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.16)] text-[#222222] animate-sheet-up">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF1F2] border border-[#FFE1E4] text-[#E23744] text-[11px] font-semibold">
              <ShieldAlert className="w-3 h-3" /> Demo sandbox
            </span>
            <h3 className="font-display font-bold text-[20px] sm:text-[22px] text-[#222222] mt-2">
              Simulated Demo Payment
            </h3>
            <p className="text-[12px] font-medium text-[#E23744] mt-0.5">
              DEMO PAYMENT — NO REAL MONEY WILL BE CHARGED
            </p>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7] transition-colors"
              aria-label="Close demo payment modal"
            >
              <X className="w-[18px] h-[18px]" />
            </button>
          )}
        </div>

        {/* Method indicator */}
        <div className="grid grid-cols-2 gap-2.5 text-[13px]">
          <button
            type="button"
            disabled={processing}
            onClick={() => setSelectedMethod('DEMO_UPI')}
            className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-colors ${
              activeMethod === 'DEMO_UPI'
                ? 'bg-[#FFF1F2] border-[#E23744] text-[#E23744]'
                : 'bg-[#F7F7F7] border-[#EBEBEB] text-[#6A6A6A]'
            }`}
          >
            <Smartphone className="w-4 h-4" /> Demo UPI
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={() => setSelectedMethod('DEMO_CARD')}
            className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-colors ${
              activeMethod === 'DEMO_CARD'
                ? 'bg-[#FFF1F2] border-[#E23744] text-[#E23744]'
                : 'bg-[#F7F7F7] border-[#EBEBEB] text-[#6A6A6A]'
            }`}
          >
            <CreditCard className="w-4 h-4" /> Demo Card
          </button>
        </div>

        {/* Order Summary */}
        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-4 space-y-2 text-[13px]">
          <div className="flex justify-between text-[#6A6A6A]">
            <span>Order reference</span>
            <span className="font-semibold text-[#222222] tabular-nums">#{orderNumber || orderId.slice(-6)}</span>
          </div>
          {items.length > 0 && (
            <div className="text-[12px] text-[#6A6A6A] border-t border-[#EBEBEB] pt-2 max-h-24 overflow-y-auto space-y-1">
              {items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{it.quantity}× {it.name}</span>
                  <span className="tabular-nums">{it.priceLabel || ''}</span>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-[#EBEBEB] pt-2 space-y-1">
            {subtotalLabel && (
              <div className="flex justify-between text-[#6A6A6A]">
                <span>Subtotal</span>
                <span className="tabular-nums">{subtotalLabel}</span>
              </div>
            )}
            <div className="flex justify-between text-[#6A6A6A]">
              <span>Delivery / service fee</span>
              <span className="tabular-nums">{feeLabel}</span>
            </div>
            <div className="flex justify-between font-bold text-[15px] text-[#222222] pt-1">
              <span>Payable total</span>
              <span className="text-[#E23744] tabular-nums">{totalLabel}</span>
            </div>
          </div>
        </div>

        <p className="text-[12px] text-[#6A6A6A] leading-relaxed">
          Prototype sandbox adapter — does not collect card numbers, CVVs, or UPI PINs. Choose a simulated outcome:
        </p>

        {failureMessage && (
          <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-xl p-3 text-[12px] text-[#C81E2E] flex items-start gap-2">
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{failureMessage}</span>
          </div>
        )}

        {resultRef && (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-3 text-[12px] text-[#222222] font-medium tabular-nums">
            Confirmed reference: {resultRef}
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            disabled={processing}
            onClick={() => executeSimulation('SUCCESS')}
            className="btn-primary w-full py-3 text-[14px]"
          >
            {processing ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" /> Simulating transaction...
              </>
            ) : failureMessage ? (
              <>
                <RotateCw className="w-4 h-4" /> Retry demo payment
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Simulate payment success ({totalLabel})
              </>
            )}
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => executeSimulation('FAILURE')}
            className="btn-secondary w-full py-2.5 text-[13px]"
          >
            <XCircle className="w-4 h-4 text-[#E23744]" /> Simulate payment failure
          </button>

          {onQuickUpiConfirm && (
            <button
              type="button"
              disabled={processing}
              onClick={onQuickUpiConfirm}
              className="mt-1 min-h-[40px] px-3 rounded-full text-[12.5px] font-medium text-[#6A6A6A] hover:text-[#E23744] hover:bg-[#FFF1F2] transition-colors"
            >
              Use direct instant Demo UPI confirmation
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default UnifiedDemoPaymentModal;
