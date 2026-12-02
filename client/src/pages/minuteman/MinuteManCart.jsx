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
  Zap, 
  AlertTriangle,
  Package,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';

const MinuteManCart = () => {
  const { 
    cartItems, 
    updateQuantity, 
    removeFromCart, 
    clearCart, 
    cartSubtotal, 
    cartCount,
    refreshCartValidation 
  } = useMinuteManCart();

  const navigate = useNavigate();

  // Validate prices & stock with backend on cart mount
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
      <div className="max-w-xl mx-auto px-4 py-24 text-center text-[#F5F7F2] space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-[#101710] border border-[#263323] flex items-center justify-center mx-auto text-[#929B90] shadow-xl">
          <ShoppingBag className="w-8 h-8 opacity-40 text-[#8FFF00]" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display font-black text-2xl text-[#F5F7F2]">Your Minute Bag is Empty</h2>
          <p className="text-xs text-[#B1B9AF] max-w-sm mx-auto">
            Add midnight snacks, cold drinks, instant noodles, or hostel essentials for doorstep room delivery.
          </p>
        </div>
        <Link 
          to="/minuteman" 
          className="btn-lime px-6 py-3 rounded-xl font-black text-xs inline-flex items-center gap-2 shadow-lg hover:scale-105 transition-transform"
        >
          Browse Minute Man Store →
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 text-[#F5F7F2] space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#263323]">
        <div className="flex items-center gap-3">
          <Link 
            to="/minuteman" 
            className="p-2 rounded-xl bg-[#101710] border border-[#263323] text-[#B1B9AF] hover:text-[#8FFF00] transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display font-black text-2xl text-[#F5F7F2] flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#8FFF00] fill-[#8FFF00]" /> Minute Bag Review
            </h1>
            <p className="text-xs text-[#B1B9AF]">{cartCount} items selected for hostel room delivery</p>
          </div>
        </div>

        <button 
          onClick={clearCart} 
          className="text-xs text-[#929B90] hover:text-[#FF5555] transition flex items-center gap-1 font-semibold"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear Bag
        </button>
      </div>

      {/* Warning banner if items became unavailable */}
      {hasUnavailableItems && (
        <div className="bg-[#FF5555]/10 border border-[#FF5555]/40 rounded-2xl p-4 flex items-center gap-3 text-xs text-[#FF5555]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div className="flex-1">
            <span className="font-bold block">Some items in your bag exceed available depot stock</span>
            <p className="text-[11px] text-[#B1B9AF]">
              Please adjust item quantities or remove unavailable items before proceeding to checkout preparation.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items List */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => {
            const availableStock = item.availableStock !== undefined ? item.availableStock : 99;
            const isOutOfStock = availableStock <= 0;
            const isOverRequested = item.quantity > availableStock;

            return (
              <div
                key={item.productId}
                className={`bg-[#101710] border rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl transition ${
                  isOutOfStock || isOverRequested
                    ? 'border-[#FF5555]/50'
                    : 'border-[#263323] hover:border-[#8FFF00]/30'
                }`}
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.image || 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=200'}
                    alt={item.name}
                    className="w-16 h-16 rounded-2xl object-cover bg-[#151F15] border border-[#263323] shrink-0"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=200';
                    }}
                  />
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-[#F5F7F2] line-clamp-1">{item.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-[#929B90]">
                      <span className="text-[#8FFF00] font-mono font-bold">₹{Number(item.price).toFixed(2)}</span>
                      <span>•</span>
                      <span>{item.packageSize || item.unit || 'pack'}</span>
                    </div>

                    {isOutOfStock ? (
                      <span className="text-[10px] font-bold text-[#FF5555] block">
                        Out of stock at your hub
                      </span>
                    ) : isOverRequested ? (
                      <span className="text-[10px] font-bold text-[#FFB547] block">
                        Only {availableStock} units available
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#929B90] block">In Stock</span>
                    )}
                  </div>
                </div>

                {/* Quantity Controls & Line Total */}
                <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-0 border-[#263323]">
                  <div className="flex items-center gap-2 bg-[#151F15] border border-[#263323] rounded-xl px-2 py-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="p-1 text-[#929B90] hover:text-[#FF5555] transition"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-bold text-xs px-2 text-[#F5F7F2]">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={item.quantity >= availableStock}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="p-1 text-[#929B90] hover:text-[#8FFF00] disabled:opacity-30 transition"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="font-mono font-black text-sm text-[#F5F7F2] min-w-[60px] text-right">
                    ₹{Number(item.subtotal || item.price * item.quantity).toFixed(2)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    className="text-[#929B90] hover:text-[#FF5555] p-1.5 transition rounded-lg hover:bg-[#151F15]"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-2">
            <Link
              to="/minuteman"
              className="text-xs text-[#8FFF00] font-bold hover:underline inline-flex items-center gap-1.5"
            >
              ← Continue shopping more essentials
            </Link>
          </div>
        </div>

        {/* Bill Summary */}
        <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 space-y-6 shadow-2xl h-fit">
          <h2 className="font-display font-bold text-base text-[#F5F7F2]">Order Bill Summary</h2>

          <div className="space-y-3 text-xs text-[#B1B9AF]">
            <div className="flex justify-between">
              <span>Items Total:</span>
              <span className="font-mono font-bold text-[#F5F7F2]">₹{cartSubtotal}</span>
            </div>
            <div className="flex justify-between">
              <span>Hostel Room Delivery Fee:</span>
              <span className="font-mono font-bold text-[#8FFF00]">₹{deliveryFee.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-[#263323] flex justify-between text-sm font-bold text-[#F5F7F2]">
              <span>Estimated Total:</span>
              <span className="font-mono font-black text-xl text-[#8FFF00]">₹{orderTotal}</span>
            </div>
          </div>

          <div className="bg-[#151F15] p-3 rounded-xl border border-[#263323] text-[11px] text-[#929B90] space-y-1">
            <p className="font-semibold text-[#F5F7F2]">No stock reservation at cart stage</p>
            <p>Live inventory and prices will be validated by the server during checkout preparation.</p>
          </div>

          <button
            onClick={() => navigate('/minuteman/checkout')}
            disabled={hasUnavailableItems}
            className="w-full btn-lime py-3.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] transition-transform"
          >
            Proceed to Checkout Preparation <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MinuteManCart;
