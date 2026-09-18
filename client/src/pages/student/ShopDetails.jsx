import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../hooks/useCart';
import { Clock, Plus, Minus, Search, ChevronRight, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const ShopDetails = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { addToCart, cart } = useCart();
  const [shop, setShop] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    const fetchShopAndMenu = async () => {
      try {
        const [shopRes, menuRes] = await Promise.all([
          axios.get(`/api/shops/${shopId}`),
          axios.get(`/api/shops/${shopId}/menu`)
        ]);
        setShop(shopRes.data);
        setMenu(menuRes.data);
        
        // Initialize quantities to 1
        const initialQuantities = {};
        menuRes.data.forEach(item => {
          initialQuantities[item._id] = 1;
        });
        setQuantities(initialQuantities);
      } catch (error) {
        console.error('Error fetching details', error);
      } finally {
        setLoading(false);
      }
    };
    fetchShopAndMenu();
  }, [shopId]);

  const handleQuantityChange = (itemId, delta) => {
    setQuantities(prev => ({
      ...prev,
      [itemId]: Math.max(1, (prev[itemId] || 1) + delta)
    }));
  };

  const handleAddToCart = (item) => {
    const qty = quantities[item._id] || 1;
    // Call addToCart multiple times to simulate quantity, or if context supports it natively, update context.
    // The existing cart context likely expects 1 per call or we loop.
    for (let i = 0; i < qty; i++) {
      addToCart(item, shopId);
    }
    
    toast.success(`Added ${qty}x ${item.name} to cart`, {
      icon: '🛒',
      style: {
        borderRadius: '10px',
        background: '#1f2937',
        color: '#fff',
      },
    });
    
    // Reset quantity back to 1
    setQuantities(prev => ({ ...prev, [item._id]: 1 }));
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
    </div>
  );
  if (!shop) return <div className="p-12 text-center text-red-500 font-bold text-xl">Shop not found.</div>;

  const categories = ['All', ...new Set(menu.map(item => item.category))];
  
  const filteredMenu = menu.filter(item => {
    const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
    >
      {/* Shop Hero Header */}
      <div className="card mb-10 overflow-hidden relative shadow-2xl rounded-3xl border-0">
        <div className="h-72 md:h-96 relative">
          <img src={shop.image} alt={shop.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent"></div>
          
          <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 text-white w-full">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className={`px-4 py-1.5 rounded-full text-sm font-black uppercase tracking-wider ${shop.isOpen ? 'bg-green-500 text-white shadow-lg shadow-green-500/30' : 'bg-red-500 text-white'}`}>
                  {shop.isOpen ? '● Open' : '● Closed'}
                </span>
                <span className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-4 py-1.5 rounded-full text-sm font-bold border border-white/10">
                  <Clock className="w-4 h-4 text-orange-400" /> ~{shop.estimatedPreparationTime} min preparation
                </span>
              </div>
              <h1 className="text-5xl md:text-6xl font-black mb-2 tracking-tight">{shop.name}</h1>
              <div className="flex items-center text-gray-300 font-medium text-lg mb-4">
                <MapPin className="w-5 h-5 mr-1" /> {shop.foodCourtId?.name || 'Main Campus'}
              </div>
              {shop.description && <p className="text-gray-300 max-w-2xl text-lg">{shop.description}</p>}
            </motion.div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-10 relative">
        <div className="flex-grow">
          {/* Menu Navigation & Search */}
          <div className="sticky top-[64px] z-20 bg-background/95 backdrop-blur-md pt-6 pb-4 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <h2 className="text-3xl font-black text-gray-900">Menu</h2>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="Search menu..." 
                  className="w-full md:w-72 pl-12 pr-4 py-3 rounded-full border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div className="flex overflow-x-auto hide-scrollbar gap-3 pb-2 pt-2">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`whitespace-nowrap px-6 py-2.5 rounded-full font-bold transition-all duration-200 ${
                    activeCategory === cat 
                      ? 'bg-gray-900 text-white shadow-md' 
                      : 'bg-white text-gray-500 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Menu Grid */}
          {filteredMenu.length === 0 ? (
            <div className="text-center p-16 text-gray-500 bg-white rounded-3xl border border-dashed border-gray-300">
              <Search className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p className="text-xl font-bold">No items found matching your criteria.</p>
            </div>
          ) : (
            <motion.div layout className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-20 lg:pb-0">
              <AnimatePresence>
                {filteredMenu.map((item) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    key={item._id} 
                    className="bg-white rounded-3xl border border-gray-100 flex flex-col h-full shadow-sm hover:shadow-xl hover:border-blue-200 transition-all group overflow-hidden"
                  >
                    {/* Add Image support if it exists in DB, else use a placeholder or stylized header */}
                    <div className="h-40 bg-gray-100 relative overflow-hidden">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-blue-50 to-orange-50 flex items-center justify-center">
                           <span className="text-6xl opacity-10 font-black tracking-tighter">EazyEats</span>
                        </div>
                      )}
                      {!item.isAvailable && (
                        <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                          <span className="bg-red-500 text-white px-4 py-1 rounded-full font-black text-sm uppercase tracking-wider shadow-lg">Sold Out</span>
                        </div>
                      )}
                      {item.isAvailable && (
                         <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-gray-600 shadow-sm">
                           {item.category}
                         </div>
                      )}
                    </div>

                    <div className="p-5 flex-grow flex flex-col">
                      <div className="mb-2">
                        <h4 className="font-black text-xl text-gray-900 leading-tight mb-1">{item.name}</h4>
                        <p className="text-sm text-gray-500 line-clamp-2">{item.description}</p>
                      </div>
                      
                      <div className="mt-auto pt-4 flex items-center justify-between">
                        <div className="font-black text-2xl text-gray-900">₹{item.price}</div>
                        
                        <div className="flex items-center gap-3">
                          {/* Quantity Selector */}
                          <div className="flex items-center bg-gray-50 rounded-full border border-gray-200 p-1">
                            <button 
                              onClick={() => handleQuantityChange(item._id, -1)}
                              disabled={!item.isAvailable || (quantities[item._id] || 1) <= 1}
                              className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-gray-500 shadow-sm disabled:opacity-50 hover:text-primary transition-colors"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-8 text-center font-bold text-gray-900">
                              {quantities[item._id] || 1}
                            </span>
                            <button 
                              onClick={() => handleQuantityChange(item._id, 1)}
                              disabled={!item.isAvailable}
                              className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-gray-500 shadow-sm hover:text-primary transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                          
                          {/* Add Button */}
                          <button 
                            onClick={() => handleAddToCart(item)}
                            disabled={!item.isAvailable || !shop.isOpen}
                            className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:bg-gray-300 disabled:shadow-none hover:-translate-y-1 transition-all"
                          >
                            <Plus className="w-6 h-6" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>

        {/* Sticky Cart Summary */}
        <div className="hidden lg:block w-[350px] flex-shrink-0">
          <div className="sticky top-28 bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50">
              <h3 className="text-xl font-black flex items-center justify-between text-gray-900">
                Your Order
                <span className="bg-primary text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                  {cart.items.reduce((s,i) => s + i.quantity, 0)} items
                </span>
              </h3>
            </div>
            
            {cart.items.length === 0 ? (
              <div className="text-center text-gray-400 py-16 px-6 flex flex-col items-center">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                  <ShoppingCartIcon className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-gray-500 font-bold">Your cart is empty.</p>
                <p className="text-sm mt-1">Add some delicious items from the menu!</p>
              </div>
            ) : (
              <div className="p-6 flex flex-col h-[calc(100vh-350px)] min-h-[300px]">
                <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar space-y-4 mb-6">
                  {cart.items.map(item => (
                    <motion.div layout key={item.menuItemId} className="flex justify-between items-start text-sm group">
                      <div className="flex-1 pr-4">
                        <div className="font-bold text-gray-900">{item.quantity}x {item.name}</div>
                        <div className="text-gray-400 text-xs mt-1">₹{item.price} each</div>
                      </div>
                      <div className="font-black text-gray-900">₹{item.subtotal}</div>
                    </motion.div>
                  ))}
                </div>
                
                <div className="mt-auto border-t border-gray-100 pt-5">
                  <div className="flex justify-between items-center text-gray-500 mb-2 font-medium">
                    <span>Subtotal</span>
                    <span>₹{cart.items.reduce((s,i) => s + i.subtotal, 0)}</span>
                  </div>
                  <div className="flex justify-between items-center text-gray-500 mb-4 font-medium">
                    <span>Demo Payment</span>
                    <span>₹0</span>
                  </div>
                  <div className="flex justify-between items-center font-black text-2xl mb-6">
                    <span className="text-gray-900">Total</span>
                    <span className="text-primary">₹{cart.items.reduce((s,i) => s + i.subtotal, 0)}</span>
                  </div>
                  
                  <button 
                    onClick={() => navigate('/student/checkout')}
                    className="w-full bg-primary hover:bg-primary-dark text-white py-4 rounded-2xl font-bold shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 group transition-all hover:-translate-y-1"
                  >
                    Proceed to Checkout <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Mobile Floating Cart Button */}
      {cart.items.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-lg border-t border-gray-200 z-50">
          <button 
            onClick={() => navigate('/student/checkout')}
            className="w-full bg-primary hover:bg-primary-dark text-white py-4 px-6 rounded-2xl font-bold shadow-xl shadow-blue-500/20 flex items-center justify-between transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="bg-white/20 px-4 py-1.5 rounded-full text-sm font-black">
                {cart.items.reduce((s,i) => s + i.quantity, 0)}
              </span>
              <span>Checkout</span>
            </div>
            <span className="font-black text-xl">₹{cart.items.reduce((s,i) => s + i.subtotal, 0)}</span>
          </button>
        </div>
      )}
    </motion.div>
  );
};

// SVG Icon for empty cart
const ShoppingCartIcon = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
  </svg>
);

export default ShopDetails;
