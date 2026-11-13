import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, ArrowLeft, Clock, ShieldCheck } from 'lucide-react';

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();
  const navigate = useNavigate();

  if (cart.items.length === 0) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center py-20 px-4 bg-[#050705] text-[#F5F7F2]">
        <div className="w-24 h-24 bg-[#101710] border border-[#263323] rounded-3xl flex items-center justify-center mb-6 text-[#8FFF00] shadow-[0_0_20px_rgba(143, 255, 0,0.15)]">
          <ShoppingBag className="w-12 h-12 stroke-[1.8]" />
        </div>
        <h2 className="font-display font-black text-3xl text-[#F5F7F2] mb-2 text-center">
          Your Tray is Empty
        </h2>
        <p className="text-[#B1B9AF] mb-8 text-sm sm:text-base text-center max-w-md font-normal">
          Looks like you haven't added anything to your campus pre-order tray yet.
        </p>
        <Link 
          to="/student/shops" 
          className="btn-lime px-8 py-3.5 text-sm font-bold rounded-xl shadow-[0_2px_12px_rgba(143, 255, 0,0.3)]"
        >
          Explore Campus Canteens →
        </Link>
      </div>
    );
  }

  const totalItemCount = cart.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-[#263323]">
          <div>
            <Link
              to="/student/shops"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] hover:text-[#A3FF12] mb-2.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Continue Browsing Menus
            </Link>
            <h1 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
              Review Your Pre-Order
            </h1>
          </div>
          <button 
            onClick={clearCart} 
            className="text-xs text-[#FF5555] hover:text-red-400 font-bold flex items-center gap-1.5 bg-[#101710] border border-[#263323] px-3.5 py-2 rounded-xl transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Tray
          </button>
        </div>
        
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Items List */}
          <div className="flex-grow space-y-4">
            <div className="bg-[#101710] border border-[#263323] rounded-3xl shadow-xl overflow-hidden">
              <div className="p-4 sm:p-5 bg-[#151F15] border-b border-[#263323] flex justify-between items-center">
                <h2 className="font-display font-bold text-sm text-[#F5F7F2] uppercase tracking-wider">
                  Tray Dishes ({totalItemCount})
                </h2>
                <span className="text-xs text-[#8FFF00] font-semibold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Campus Counter Pickup
                </span>
              </div>

              <div className="divide-y divide-[#263323]">
                {cart.items.map((item) => (
                  <div key={item.menuItemId} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#151F15]/50 transition-colors">
                    <div className="flex-1">
                      <h3 className="font-display font-bold text-[#F5F7F2] text-base sm:text-lg">
                        {item.name}
                      </h3>
                      <div className="text-xs text-[#B1B9AF] font-medium mt-0.5">
                        ₹{item.price}.00 each
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                      {/* Qty changer */}
                      <div className="flex items-center bg-[#151F15] rounded-xl p-1 border border-[#263323]">
                        <button 
                          onClick={() => updateQuantity(item.menuItemId, -1)}
                          className="w-7 h-7 bg-[#101710] rounded-lg flex items-center justify-center text-[#F5F7F2] hover:text-[#8FFF00] transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center font-bold text-sm text-[#F5F7F2]">
                          {item.quantity}
                        </span>
                        <button 
                          onClick={() => updateQuantity(item.menuItemId, 1)}
                          className="w-7 h-7 bg-[#101710] rounded-lg flex items-center justify-center text-[#F5F7F2] hover:text-[#8FFF00] transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      
                      {/* Subtotal */}
                      <div className="text-right w-24">
                        <div className="font-display font-black text-[#F5F7F2] text-base sm:text-lg">
                          ₹{item.subtotal}.00
                        </div>
                      </div>
                      
                      <button 
                        onClick={() => removeFromCart(item.menuItemId)}
                        className="text-[#929B90] hover:text-[#FF5555] p-1.5 transition-colors"
                        title="Remove dish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Order Summary Box */}
          <div className="lg:w-80 shrink-0">
            <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-2xl sticky top-24 space-y-5">
              <h2 className="font-display font-bold text-xl text-[#F5F7F2] pb-3 border-b border-[#263323]">
                Order Summary
              </h2>
              
              <div className="space-y-3 text-xs font-medium text-[#B1B9AF]">
                <div className="flex justify-between">
                  <span>Subtotal ({totalItemCount} items)</span>
                  <span className="font-bold text-[#F5F7F2]">₹{cartTotal}.00</span>
                </div>
                <div className="flex justify-between">
                  <span>Campus Counter Pickup Fee</span>
                  <span className="font-bold text-[#8FFF00]">FREE</span>
                </div>
                <div className="flex justify-between">
                  <span>Service Tax & Packaging</span>
                  <span className="font-bold text-[#8FFF00]">₹0.00</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Kitchen Prep</span>
                  <span className="font-bold text-[#8FFF00]">~10 mins</span>
                </div>
              </div>
              
              <div className="border-t border-dashed border-[#263323] pt-4 flex justify-between items-center">
                <span className="font-display font-bold text-sm uppercase text-[#929B90]">Total Due</span>
                <span className="font-display font-black text-2xl text-[#8FFF00]">₹{cartTotal}.00</span>
              </div>
              
              <button 
                onClick={() => navigate('/student/checkout')}
                className="btn-lime w-full py-3.5 text-sm font-bold flex justify-center items-center gap-2 shadow-[0_2px_12px_rgba(143, 255, 0,0.3)]"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-[#929B90]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#8FFF00]" />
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
