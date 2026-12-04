import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, ArrowLeft, Clock, ShieldCheck } from 'lucide-react';

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();
  const navigate = useNavigate();

  if (cart.items.length === 0) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center py-20 px-5 bg-[#FFFFFF] text-[#222222]">
        <div className="w-20 h-20 bg-[#F7F7F7] border border-[#EBEBEB] rounded-3xl flex items-center justify-center mb-6 text-[#E23744]">
          <ShoppingBag className="w-9 h-9 stroke-[1.7]" />
        </div>
        <h2 className="font-display font-bold text-[28px] text-[#222222] tracking-[-0.03em] mb-2 text-center">
          Your tray is empty
        </h2>
        <p className="text-[#6A6A6A] mb-8 text-[15px] text-center max-w-md">
          Add dishes from any open campus canteen to pre-order ahead of your break.
        </p>
        <Link to="/student/shops" className="btn-primary-lg text-[15px] px-7 py-3.5">
          Explore campus canteens
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const totalItemCount = cart.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#222222] py-6 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-[#EBEBEB]">
          <div>
            <Link
              to="/student/shops"
              className="inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] mb-1 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Continue browsing menus
            </Link>
            <h1 className="font-display font-bold text-[28px] sm:text-[38px] text-[#222222] tracking-[-0.03em] leading-tight">
              Review your pre-order
            </h1>
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="self-start sm:self-auto min-h-[40px] text-[13.5px] text-[#6A6A6A] hover:text-[#E23744] font-medium flex items-center gap-1.5 bg-[#F7F7F7] hover:bg-[#FFF1F2] border border-[#EBEBEB] px-4 py-2 rounded-full transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear tray
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Items List */}
          <div className="flex-grow">
            <div className="bg-[#FFFFFF] border border-[#EBEBEB] rounded-[24px] overflow-hidden">
              <div className="px-6 py-4 bg-[#F7F7F7] border-b border-[#EBEBEB] flex justify-between items-center">
                <h2 className="font-display font-semibold text-[14px] text-[#222222]">
                  Tray items ({totalItemCount})
                </h2>
                <span className="text-[13px] text-[#6A6A6A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#E23744]" /> Counter pickup
                </span>
              </div>

              <div className="divide-y divide-[#EBEBEB]">
                {cart.items.map((item) => (
                  <div
                    key={item.menuItemId}
                    className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1">
                      <h3 className="font-display font-semibold text-[16px] text-[#222222]">
                        {item.name}
                      </h3>
                      <div className="text-[13px] text-[#6A6A6A] mt-0.5 tabular-nums">
                        ₹{item.price} each
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5 w-full sm:w-auto">
                      <div className="flex items-center bg-[#F7F7F7] rounded-full p-1 border border-[#EBEBEB]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.menuItemId, -1)}
                          aria-label={`Decrease ${item.name}`}
                          className="w-10 h-10 sm:w-8 sm:h-8 bg-[#FFFFFF] rounded-full flex items-center justify-center text-[#222222] hover:text-[#E23744] transition-colors"
                        >
                          <Minus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                        </button>
                        <span className="w-9 text-center font-semibold text-[15px] sm:text-[14px] text-[#222222] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.menuItemId, 1)}
                          aria-label={`Increase ${item.name}`}
                          className="w-10 h-10 sm:w-8 sm:h-8 bg-[#FFFFFF] rounded-full flex items-center justify-center text-[#222222] hover:text-[#E23744] transition-colors"
                        >
                          <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[68px] sm:w-20">
                        <div className="font-display font-bold text-[16px] text-[#222222] tabular-nums">
                          ₹{item.subtotal}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.menuItemId)}
                        className="w-10 h-10 flex items-center justify-center text-[#8C8C8C] hover:text-[#E23744] rounded-full hover:bg-[#FFF1F2] transition-colors shrink-0"
                        title="Remove dish"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:w-80 shrink-0">
            <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-[24px] p-6 sticky top-24 space-y-5">
              <h2 className="font-display font-bold text-[19px] text-[#222222] pb-3.5 border-b border-[#EBEBEB]">
                Order summary
              </h2>

              <div className="space-y-3 text-[14px] text-[#6A6A6A]">
                <div className="flex justify-between">
                  <span>Subtotal ({totalItemCount} items)</span>
                  <span className="font-semibold text-[#222222] tabular-nums">₹{cartTotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>Counter pickup fee</span>
                  <span className="font-semibold text-[#E23744]">Free</span>
                </div>
                <div className="flex justify-between">
                  <span>Packaging</span>
                  <span className="font-semibold text-[#222222] tabular-nums">₹0</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated prep</span>
                  <span className="font-semibold text-[#222222]">~10 min</span>
                </div>
              </div>

              <div className="border-t border-[#EBEBEB] pt-4 flex justify-between items-center">
                <span className="font-display font-semibold text-[15px] text-[#222222]">Total</span>
                <span className="font-display font-bold text-[24px] text-[#222222] tabular-nums">₹{cartTotal}</span>
              </div>

              <button
                onClick={() => navigate('/student/checkout')}
                className="btn-primary w-full py-3.5 text-[14px]"
              >
                Proceed to checkout
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-1 flex items-center justify-center gap-1.5 text-[12px] text-[#6A6A6A]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#E23744]" />
                Direct kitchen order dispatch
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
