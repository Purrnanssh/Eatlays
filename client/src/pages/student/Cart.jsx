import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();
  const navigate = useNavigate();

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-32 h-32 bg-blue-50 rounded-full flex items-center justify-center mb-6 text-primary shadow-inner">
          <ShoppingBag className="w-16 h-16" />
        </div>
        <h2 className="text-3xl font-black text-gray-900 mb-3">Your cart is feeling light</h2>
        <p className="text-gray-500 mb-10 text-lg">Looks like you haven't added anything to your cart yet.</p>
        <Link to="/student/shops" className="bg-primary hover:bg-primary-dark text-white font-bold px-10 py-4 rounded-full text-lg shadow-lg shadow-blue-500/30 transition-all hover:-translate-y-1">
          Explore Food Courts
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Review Your Order</h1>
      
      <div className="flex flex-col md:flex-row gap-8">
        <div className="flex-grow">
          <div className="card overflow-hidden">
            <div className="p-6 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-bold text-gray-700">Order Items</h2>
              <button onClick={clearCart} className="text-sm text-red-500 hover:text-red-700 font-medium flex items-center">
                <Trash2 className="w-4 h-4 mr-1" /> Clear All
              </button>
            </div>
            <div className="p-0">
              {cart.items.map((item) => (
                <div key={item.menuItemId} className="p-6 border-b border-gray-100 last:border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-900 text-lg">{item.name}</h3>
                    <div className="text-gray-500 font-medium mt-1">₹{item.price} each</div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                    <div className="flex items-center bg-gray-50 rounded-lg p-1 border border-gray-200">
                      <button 
                        onClick={() => updateQuantity(item.menuItemId, -1)}
                        className="p-1 hover:bg-white rounded text-gray-600 hover:text-primary transition-colors shadow-sm"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="w-12 text-center font-bold text-gray-900">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.menuItemId, 1)}
                        className="p-1 hover:bg-white rounded text-gray-600 hover:text-primary transition-colors shadow-sm"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                    
                    <div className="text-right w-20">
                      <div className="font-bold text-gray-900 text-lg">₹{item.subtotal}</div>
                    </div>
                    
                    <button 
                      onClick={() => removeFromCart(item.menuItemId)}
                      className="text-gray-400 hover:text-red-500 p-2 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="md:w-80 flex-shrink-0">
          <div className="card p-6 sticky top-24">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>
            
            <div className="space-y-4 mb-6 text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal ({cart.items.length} items)</span>
                <span className="font-medium text-gray-900">₹{cartTotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxes & Fees</span>
                <span className="font-medium text-green-600">Free (MVP)</span>
              </div>
            </div>
            
            <div className="border-t border-gray-200 pt-4 mb-8 flex justify-between items-center">
              <span className="text-lg font-bold text-gray-900">Total</span>
              <span className="text-2xl font-extrabold text-primary">₹{cartTotal}</span>
            </div>
            
            <button 
              onClick={() => navigate('/student/checkout')}
              className="btn-primary w-full py-4 text-lg shadow-lg shadow-blue-500/30 flex justify-center items-center gap-2"
            >
              Proceed to Checkout <ArrowRight className="w-5 h-5" />
            </button>
            <div className="mt-4 text-center">
              <Link to={`/student/shop/${cart.shopId}`} className="text-sm font-medium text-gray-500 hover:text-primary">
                Wait, I want to add more items
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
