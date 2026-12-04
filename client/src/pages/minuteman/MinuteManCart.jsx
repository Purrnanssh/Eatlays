import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMinuteManCart } from '../../context/MinuteManCartContext';
import {
  ShoppingBag,
  ArrowRight,
  Trash2,
  Plus,
  Minus,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react';

const MinuteManCart = () => {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    cartSubtotal,
    cartCount,
    refreshCartValidation,
  } = useMinuteManCart();

  const navigate = useNavigate();

  useEffect(() => {
    refreshCartValidation();
  }, [refreshCartValidation]);

  const deliveryFee = cartItems.length > 0 ? 10 : 0;
  const orderTotal = (Number(cartSubtotal) + deliveryFee).toFixed(2);

  const hasUnavailableItems = cartItems.some(
    (item) => item.isAvailable === false || (item.availableStock !== undefined && item.quantity > item.availableStock)
  );

  if (cartItems.length === 0) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center px-5 py-20 bg-[#FFFFFF] text-[#222222] text-center space-y-5">
        <div className="w-20 h-20 rounded-3xl bg-[#F7F7F7] border border-[#EBEBEB] flex items-center justify-center text-[#E23744]">
          <ShoppingBag className="w-9 h-9 stroke-[1.7]" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display font-bold text-[28px] text-[#222222] tracking-[-0.03em]">
            Your Minute Bag is empty
          </h2>
          <p className="text-[15px] text-[#6A6A6A] max-w-sm mx-auto">
            Add snacks, cold drinks, instant noodles, or daily hostel essentials for room doorstep delivery.
          </p>
        </div>
        <Link to="/minuteman" className="btn-primary-lg px-7 py-3.5 text-[15px]">
          Browse Minute Man
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <div>
            <Link
              to="/minuteman"
              className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Continue shopping
            </Link>
            <h1 className="font-display font-bold text-[28px] sm:text-[38px] text-[#222222] tracking-[-0.03em] leading-tight">
              Minute Bag
            </h1>
            <p className="text-[14px] text-[#6A6A6A] mt-1">
              {cartCount} item{cartCount !== 1 ? 's' : ''} ready for hostel room delivery
            </p>
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="self-start sm:self-auto min-h-[40px] text-[13.5px] text-[#6A6A6A] hover:text-[#E23744] bg-[#F7F7F7] hover:bg-[#FFF1F2] border border-[#EBEBEB] px-4 py-2 rounded-full transition-colors flex items-center gap-1.5 font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear bag
          </button>
        </div>

        {hasUnavailableItems && (
          <div className="bg-[#FFF1F2] border border-[#FFE1E4] rounded-2xl p-4 flex items-start gap-3 text-[13px] text-[#C81E2E]">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#222222]">Some items exceed available depot stock</p>
              <p className="text-[#6A6A6A] mt-0.5">
                Please adjust quantities or remove unavailable items before continuing.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cartItems.map((item) => {
              const availableStock = item.availableStock !== undefined ? item.availableStock : 99;
              const isOutOfStock = availableStock <= 0;
              const isOverRequested = item.quantity > availableStock;

              return (
                <div
                  key={item.productId}
                  className={`bg-[#FFFFFF] border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    isOutOfStock || isOverRequested ? 'border-[#E23744]' : 'border-[#EBEBEB]'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#FBFAF8] border border-[#EFECE8] p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={item.image || 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1776398906000-172.png'}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain mix-blend-multiply"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1776398906000-172.png';
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display font-semibold text-[15px] text-[#222222] line-clamp-1">{item.name}</h3>
                      <div className="flex items-center gap-2 text-[13px] text-[#6A6A6A] tabular-nums">
                        <span className="font-semibold text-[#222222]">₹{Number(item.price).toFixed(2)}</span>
                        <span>·</span>
                        <span>{item.packageSize || item.unit || 'pack'}</span>
                      </div>
                      {isOutOfStock ? (
                        <span className="text-[12px] font-medium text-[#E23744] block">Out of stock at your hub</span>
                      ) : isOverRequested ? (
                        <span className="text-[12px] font-medium text-[#E23744] block">Only {availableStock} left</span>
                      ) : (
                        <span className="text-[12px] text-[#8C8C8C] block">In stock</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pt-3 sm:pt-0 border-t sm:border-0 border-[#EBEBEB]">
                    <div className="flex items-center gap-1 bg-[#F7F7F7] border border-[#EBEBEB] rounded-full p-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-[#FFFFFF] flex items-center justify-center text-[#222222] hover:text-[#E23744] transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <span className="font-semibold text-[15px] sm:text-[14px] px-2.5 text-[#222222] tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= availableStock}
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-[#FFFFFF] flex items-center justify-center text-[#222222] hover:text-[#E23744] disabled:opacity-35 transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>

                    <span className="font-display font-bold text-[16px] text-[#222222] min-w-[68px] text-right tabular-nums">
                      ₹{Number(item.subtotal || item.price * item.quantity).toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="w-10 h-10 flex items-center justify-center text-[#8C8C8C] hover:text-[#E23744] rounded-full hover:bg-[#FFF1F2] transition-colors shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-6 space-y-5 h-fit sticky top-24">
            <h2 className="font-display font-bold text-[19px] text-[#222222] pb-3.5 border-b border-[#EBEBEB]">
              Order summary
            </h2>

            <div className="space-y-3 text-[14px] text-[#6A6A6A]">
              <div className="flex justify-between">
                <span>Items total</span>
                <span className="font-semibold text-[#222222] tabular-nums">₹{cartSubtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Hostel delivery fee</span>
                <span className="font-semibold text-[#222222] tabular-nums">₹{deliveryFee.toFixed(2)}</span>
              </div>
              <div className="pt-3.5 border-t border-[#EBEBEB] flex justify-between items-center text-[15px] font-bold text-[#222222]">
                <span>Estimated total</span>
                <span className="font-display text-[22px] text-[#222222] tabular-nums">₹{orderTotal}</span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] p-3.5 rounded-xl border border-[#EBEBEB] text-[12px] text-[#6A6A6A] leading-relaxed">
              Live inventory and prices are confirmed with your assigned hub at checkout.
            </div>

            <button
              onClick={() => navigate('/minuteman/checkout')}
              disabled={hasUnavailableItems}
              className="btn-primary w-full py-3.5 text-[14px]"
            >
              Continue to checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MinuteManCart;
