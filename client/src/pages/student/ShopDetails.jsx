import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../hooks/useCart';
import { Clock, Plus, Minus, Search, ChevronRight, MapPin, ShoppingBag, ArrowLeft, Star, Sparkles, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { AUTHENTIC_MENUS } from '../../data/authenticMenus';

const HEX_24_REGEX = /^[a-fA-F0-9]{24}$/;
const isShowcaseItem = (item) =>
  !item || item.isShowcaseOnly === true || item.isOrderable === false || !HEX_24_REGEX.test(String(item._id || ''));

const markShowcaseItems = (items = []) =>
  items.map((item) => ({ ...item, isShowcaseOnly: true, isOrderable: false }));

// Helper to resolve the user's authentic menu for any outlet
const resolveAuthenticMenu = (shopIdentifier, shopName) => {
  const norm = (str) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = norm(shopName || shopIdentifier);

  for (const [key, items] of Object.entries(AUTHENTIC_MENUS)) {
    const kNorm = norm(key);
    if (target.includes(kNorm) || kNorm.includes(target)) {
      return { outletName: key, items };
    }
  }

  if (target.includes('kitchenette')) return { outletName: 'Kitchen Ette', items: AUTHENTIC_MENUS['Kitchen Ette'] };
  if (target.includes('chaisutta')) return { outletName: 'Chai Sutta Bar', items: AUTHENTIC_MENUS['Chai Sutta Bar'] };
  if (target.includes('proteinhouse')) return { outletName: 'Protein House', items: AUTHENTIC_MENUS['Protein House'] };
  if (target.includes('nandjuice')) return { outletName: 'Nand Juice', items: AUTHENTIC_MENUS['Nand Juice'] };
  if (target.includes('soyachaap') || target.includes('amritsari')) return { outletName: 'Soya Chaap Amritsari Kulcha', items: AUTHENTIC_MENUS['Soya Chaap Amritsari Kulcha'] };
  if (target.includes('basant')) return { outletName: 'Basant Ice Cream', items: AUTHENTIC_MENUS['Basant Ice Cream'] };
  if (target.includes('southcity') || target.includes('southcentre')) return { outletName: 'South City Café', items: AUTHENTIC_MENUS['South City Café'] };
  if (target.includes('belgian') || target.includes('waffle')) return { outletName: 'Belgian Waffle', items: AUTHENTIC_MENUS['Belgian Waffle'] };
  if (target.includes('ovenexpress')) return { outletName: 'Oven Express', items: AUTHENTIC_MENUS['Oven Express'] };
  if (target.includes('hangout')) return { outletName: 'Hangouts', items: AUTHENTIC_MENUS['Hangouts'] };
  if (target.includes('kathiroll') || target.includes('roll')) return { outletName: 'Kathi Roll', items: AUTHENTIC_MENUS['Kathi Roll'] };
  if (target.includes('kannu')) return { outletName: 'Kannu ki Chai', items: AUTHENTIC_MENUS['Kannu ki Chai'] };
  if (target.includes('yippee')) return { outletName: 'Yippee Café', items: AUTHENTIC_MENUS['Yippee Café'] };
  if (target.includes('chinese')) return { outletName: 'Chinese Café', items: AUTHENTIC_MENUS['Chinese Café'] };
  if (target.includes('dimsum')) return { outletName: 'Dimsum', items: AUTHENTIC_MENUS['Dimsum'] };
  if (target.includes('lamba')) return { outletName: 'Lamba Juice Bar', items: AUTHENTIC_MENUS['Lamba Juice Bar'] };
  if (target.includes('chaat')) return { outletName: 'Chaat Current', items: AUTHENTIC_MENUS['Chaat Current'] };

  return { outletName: 'NesCafe', items: AUTHENTIC_MENUS['NesCafe'] || [] };
};

const ShopDetails = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { addToCart, cart, cartTotal } = useCart();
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
          axios.get(`/api/shops/${shopId}`).catch(() => null),
          axios.get(`/api/shops/${shopId}/menu`).catch(() => null)
        ]);

        let currentShop = shopRes?.data;
        let menuItems = menuRes?.data;

        // If shop data not found via API, create clean showcase outlet details
        if (!currentShop) {
          const { outletName } = resolveAuthenticMenu(shopId);
          currentShop = {
            _id: shopId,
            name: outletName,
            location: shopId.includes('apt') ? 'Apartment Food Courts' : 'Campus Café',
            description: `Authentic ${outletName} canteen counter showcase. Browse dishes and prices.`,
            image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=1200',
            estimatedPreparationTime: 10,
            rating: '4.8',
            isOpen: true,
            isShowcaseOnly: true,
            isOrderable: false,
            foodCourtId: { name: shopId.includes('apt') ? 'Apartment Food Courts' : 'Campus Café' }
          };
        }

        // Strictly verify that menu items belong to this outlet and are not generic demo items
        const isGenericDemo = Array.isArray(menuItems) && menuItems.some(i => i.name === 'Signature Veg Cheese Sandwich' && i._id === 'item-1');
        
        if (!menuItems || !Array.isArray(menuItems) || menuItems.length === 0 || isGenericDemo) {
          const { items } = resolveAuthenticMenu(shopId, currentShop.name);
          menuItems = markShowcaseItems(items);
        }

        setShop(currentShop);
        setMenu(menuItems);
        
        const initialQuantities = {};
        menuItems.forEach(item => {
          initialQuantities[item._id] = 1;
        });
        setQuantities(initialQuantities);
      } catch (error) {
        const { outletName, items } = resolveAuthenticMenu(shopId);
        const showcaseItems = markShowcaseItems(items);
        setShop({
          _id: shopId,
          name: outletName,
          location: 'Campus Dining Counter',
          description: `Authentic ${outletName} showcase menu.`,
          image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=1200',
          estimatedPreparationTime: 10,
          rating: '4.8',
          isOpen: true,
          isShowcaseOnly: true,
          isOrderable: false,
          foodCourtId: { name: 'Campus Food Court' }
        });
        setMenu(showcaseItems);
        const initialQuantities = {};
        showcaseItems.forEach(item => {
          initialQuantities[item._id] = 1;
        });
        setQuantities(initialQuantities);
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
    if (shop?.isShowcaseOnly === true || isShowcaseItem(item)) {
      toast.error('Browse-only showcase menu: live pre-ordering is not enabled for this outlet yet.');
      return;
    }

    const qty = quantities[item._id] || 1;
    for (let i = 0; i < qty; i++) {
      addToCart(item, shopId);
    }
    
    toast.success(`Added ${qty}x ${item.name} to tray!`, {
      icon: '🛒'
    });
    setQuantities(prev => ({ ...prev, [item._id]: 1 }));
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh] bg-[#050705]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
    </div>
  );
  if (!shop) return <div className="p-16 text-center text-[#FF5555] font-black text-xl">Shop not found.</div>;

  const categories = ['All', ...new Set(menu.map(item => item.category))];
  const isShowcaseMenu =
    Boolean(shop?.isShowcaseOnly) ||
    (menu.length > 0 && menu.every(isShowcaseItem)) ||
    menu.some((item) => item?.isShowcaseOnly === true);
  
  const filteredMenu = menu.filter(item => {
    const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const cartItemCount = cart.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Back Link */}
        <div>
          <Link
            to="/student/shops"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] hover:text-[#A3FF12] bg-[#101710] border border-[#263323] px-3.5 py-2 rounded-xl transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Campus Canteens
          </Link>
        </div>

        {/* Shop Hero Header */}
        <div className="bg-[#101710] border border-[#263323] rounded-[28px] overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.6)] relative">
          <div className="h-64 sm:h-80 relative">
            <img 
              src={shop.image || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=1200'} 
              alt={shop.name} 
              className="w-full h-full object-cover" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050705] via-[#050705]/70 to-transparent"></div>
            
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10 text-white w-full">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <span className={shop.isOpen ? "badge-open" : "inline-flex items-center gap-1 bg-[#FF5555]/15 text-[#FF5555] border border-[#FF5555]/40 text-xs font-bold px-2.5 py-0.5 rounded-full"}>
                  {shop.isOpen ? "● OPEN" : "● CLOSED"}
                </span>
                <span className="flex items-center gap-1.5 bg-[#050705]/70 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-bold border border-[#263323] text-[#8FFF00]">
                  <Clock className="w-3.5 h-3.5" /> ~{shop.estimatedPreparationTime || 10} min prep time
                </span>
              </div>
              <h1 className="font-display font-black text-3xl sm:text-5xl text-[#F5F7F2] tracking-tight mb-2">
                {shop.name}
              </h1>
              <div className="flex items-center text-[#B1B9AF] font-medium text-sm mb-2">
                <MapPin className="w-4 h-4 mr-1 text-[#8FFF00]" /> {shop.foodCourtId?.name || 'Campus Café, Central Block'}
              </div>
              {shop.description && (
                <p className="text-[#B1B9AF] max-w-2xl text-xs sm:text-sm font-normal line-clamp-2">
                  {shop.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="flex flex-col lg:flex-row gap-8 relative items-start">
          <div className="flex-1 min-w-0 w-full space-y-6">
            {isShowcaseMenu && (
              <div className="bg-[#101710] border border-[#8FFF00]/35 rounded-2xl p-4 sm:p-5 flex items-start gap-3 shadow-md">
                <Info className="w-5 h-5 text-[#8FFF00] shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-[#F5F7F2] uppercase tracking-wide">
                    Browse-Only Showcase Menu
                  </p>
                  <p className="text-[#B1B9AF] leading-relaxed">
                    You can explore dishes and counter prices here, while online tray ordering is disabled until this outlet&apos;s live menu is published in the database.
                  </p>
                </div>
              </div>
            )}
            
            {/* Search and Category Filter */}
            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Category Pills */}
              <div className="flex overflow-x-auto gap-2 w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`whitespace-nowrap px-4 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                      activeCategory === cat 
                        ? 'bg-[#8FFF00] text-[#050705] border-[#8FFF00] shadow-[0_0_12px_rgba(143, 255, 0,0.3)]' 
                        : 'bg-[#151F15] text-[#B1B9AF] hover:text-[#F5F7F2] border-[#263323]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Search input */}
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929B90] w-4 h-4" />
                <input 
                  type="text" 
                  placeholder="Search dishes..." 
                  className="w-full pl-9 pr-4 py-2 bg-[#151F15] rounded-xl border border-[#263323] text-xs font-medium text-[#F5F7F2] placeholder-[#929B90] focus:outline-none focus:border-[#8FFF00]"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Menu Grid */}
            {filteredMenu.length === 0 ? (
              <div className="text-center p-12 text-[#929B90] bg-[#101710] border border-[#263323] rounded-2xl shadow-lg">
                <Search className="w-10 h-10 mx-auto text-[#929B90] mb-3" />
                <p className="font-bold text-sm text-[#B1B9AF]">No items found matching your criteria.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredMenu.map((item) => (
                  <div
                    key={item._id}
                    className="bg-[#101710] border border-[#263323] rounded-2xl p-4 sm:p-5 shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:border-[#8FFF00]/50 transition-all flex flex-col justify-between group"
                  >
                    <div className="flex gap-4 items-start">
                      {/* Fixed Dimension Dish Image */}
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-[#151F15] border border-[#263323] shadow-inner">
                        <img 
                          src={item.image || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&q=80&w=400'} 
                          alt={item.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&q=80&w=400';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#050705]/50 via-transparent to-transparent pointer-events-none"></div>
                      </div>

                      {/* Dish Details */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {/* Veg / Non-Veg Indicator */}
                            <div className={`w-3.5 h-3.5 border ${item.isVeg !== false ? 'border-[#8FFF00]' : 'border-[#FF5555]'} flex items-center justify-center p-0.5 shrink-0 rounded-[3px] bg-[#050705]`}>
                              <div className={`w-1.5 h-1.5 ${item.isVeg !== false ? 'bg-[#8FFF00]' : 'bg-[#FF5555]'} rounded-full`}></div>
                            </div>
                            <h4 className="font-display font-bold text-sm sm:text-base text-[#F5F7F2] leading-snug group-hover:text-[#8FFF00] transition-colors truncate" title={item.name}>
                              {item.name}
                            </h4>
                          </div>
                          <p className="text-xs text-[#B1B9AF] line-clamp-2 font-normal leading-relaxed">
                            {item.description || (item.category ? `Freshly prepared ${item.category} specialty at counter.` : 'Freshly prepared at the canteen counter.')}
                          </p>
                        </div>

                        <div className="font-display font-black text-base sm:text-lg text-[#F5F7F2] pt-1">
                          ₹{item.price}.00
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Row */}
                    <div className="mt-4 pt-3 border-t border-[#263323] flex items-center justify-between gap-3">
                      {/* Quantity Selector */}
                      <div className="flex items-center bg-[#151F15] rounded-xl border border-[#263323] p-0.5">
                        <button 
                          onClick={() => handleQuantityChange(item._id, -1)}
                          disabled={!item.isAvailable || (quantities[item._id] || 1) <= 1}
                          className="w-7 h-7 rounded-lg bg-[#101710] flex items-center justify-center text-[#F5F7F2] disabled:opacity-30 hover:text-[#8FFF00] hover:bg-[#151F15] transition-colors"
                          title="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-bold text-xs text-[#F5F7F2] font-mono">
                          {quantities[item._id] || 1}
                        </span>
                        <button 
                          onClick={() => handleQuantityChange(item._id, 1)}
                          disabled={!item.isAvailable}
                          className="w-7 h-7 rounded-lg bg-[#101710] flex items-center justify-center text-[#F5F7F2] disabled:opacity-30 hover:text-[#8FFF00] hover:bg-[#151F15] transition-colors"
                          title="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Add Button */}
                      {(() => {
                        const itemShowcaseOnly = Boolean(shop?.isShowcaseOnly) || isShowcaseItem(item);
                        const addDisabled = itemShowcaseOnly || !item.isAvailable || !shop.isOpen;
                        return (
                          <button 
                            onClick={() => handleAddToCart(item)}
                            disabled={addDisabled}
                            className="btn-lime px-4 py-2 text-xs font-bold rounded-xl shadow-[0_2px_8px_rgba(143, 255, 0,0.2)] hover:shadow-[0_4px_16px_rgba(143, 255, 0,0.35)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {itemShowcaseOnly
                              ? 'Browse Only'
                              : !item.isAvailable
                              ? 'Unavailable'
                              : !shop.isOpen
                              ? 'Closed'
                              : 'Add to Tray'}
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Cart Summary on Right (Desktop) */}
          <div className="hidden lg:block w-80 shrink-0">
            <div className="sticky top-24 bg-[#101710] border border-[#263323] rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
                <h3 className="font-display font-bold text-lg text-[#F5F7F2] flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#8FFF00]" /> Pre-Order Tray
                </h3>
                <span className="bg-[#8FFF00] text-[#050705] text-xs font-black px-2.5 py-0.5 rounded-full shadow-sm">
                  {cartItemCount}
                </span>
              </div>

              {cart.items.length === 0 ? (
                <div className="text-center py-8 text-[#929B90] space-y-2">
                  <ShoppingBag className="w-8 h-8 mx-auto text-[#1B261B]" />
                  <p className="text-xs font-semibold text-[#B1B9AF]">Your tray is empty</p>
                  <p className="text-[11px] text-[#929B90]">Add dishes to pre-order ahead of break</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {cart.items.map((i) => (
                      <div key={i.menuItemId} className="flex justify-between items-center text-xs py-1.5 border-b border-[#263323]/50">
                        <span className="font-medium text-[#F5F7F2] line-clamp-1">{i.quantity}x {i.name}</span>
                        <span className="font-bold text-[#8FFF00] font-mono shrink-0 ml-2">₹{i.subtotal}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#263323] flex justify-between items-center">
                    <span className="text-xs font-bold uppercase text-[#929B90]">Tray Total</span>
                    <span className="font-display font-black text-xl text-[#F5F7F2]">₹{cartTotal}.00</span>
                  </div>

                  <Link
                    to="/student/cart"
                    className="btn-lime w-full text-center block text-sm py-3 font-bold shadow-[0_2px_12px_rgba(143, 255, 0,0.3)]"
                  >
                    Review & Checkout →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Sticky Bottom Bar when Tray has items */}
        {cartItemCount > 0 && (
          <div className="lg:hidden fixed bottom-4 left-4 right-4 z-40 bg-[#101710] border border-[#1B261B] rounded-2xl p-4 shadow-[0_10px_30px_rgba(0,0,0,0.8)] flex items-center justify-between">
            <div>
              <p className="text-[10px] text-[#8FFF00] font-bold uppercase tracking-wider">{cartItemCount} Items Added</p>
              <p className="font-display font-black text-lg text-[#F5F7F2]">₹{cartTotal}.00</p>
            </div>
            <Link
              to="/student/cart"
              className="btn-lime text-xs px-5 py-2.5 rounded-xl font-bold inline-flex items-center gap-1.5 shadow-[0_2px_10px_rgba(143, 255, 0,0.3)]"
            >
              View Tray <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        )}

      </div>
    </div>
  );
};

export default ShopDetails;
