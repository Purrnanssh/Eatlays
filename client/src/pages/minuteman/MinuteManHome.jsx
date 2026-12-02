import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useMinuteManCart } from '../../context/MinuteManCartContext';
import { useAuth } from '../../hooks/useAuth';
import ProductDetailModal from '../../components/minuteman/ProductDetailModal';
import DestinationModal from '../../components/minuteman/DestinationModal';
import { 
  Zap, 
  Search, 
  MapPin, 
  ShoppingBag, 
  Plus, 
  Minus, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  ArrowRight,
  Flame,
  Coffee,
  Cookie,
  Package,
  Sun,
  Smile,
  Bookmark,
  SlidersHorizontal,
  ChevronDown,
  RefreshCw,
  UtensilsCrossed,
  Info
} from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORY_ICONS = {
  Cookie,
  Flame,
  Coffee,
  Sparkles,
  Package,
  Sun,
  Smile,
  Bookmark,
  ShoppingBag,
};

const formatPrice = (prod) => {
  if (!prod) return '0.00';
  if (prod.sellingPriceRupees) return prod.sellingPriceRupees;
  if (prod.sellingPrice >= 100 && Number.isInteger(prod.sellingPrice)) {
    return (prod.sellingPrice / 100).toFixed(2);
  }
  return Number(prod.sellingPrice).toFixed(2);
};

const MinuteManHome = () => {
  const { user } = useAuth();
  const { addToCart, cartCount, cartSubtotal, cartItems, updateQuantity, deliveryHostelId, setDeliveryHostelId } = useMinuteManCart();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Destination Resolution State
  const [destination, setDestination] = useState(null);
  const [isDestinationModalOpen, setIsDestinationModalOpen] = useState(false);
  const [selectedProductForModal, setSelectedProductForModal] = useState(null);

  // 1. Resolve User Destination on Load
  const fetchDestination = useCallback(async () => {
    try {
      const token = localStorage.getItem('eatlays_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const { data } = await axios.get('/api/minuteman/my-destination', { headers });

      if (data?.data?.resolved) {
        setDestination(data.data);
        if (data.data.hostel?._id) {
          setDeliveryHostelId(data.data.hostel._id);
        }
      } else {
        // Fallback to hostels list if no profile destination yet
        const { data: hostelList } = await axios.get('/api/minuteman/hostels');
        if (hostelList && hostelList.length > 0) {
          const firstH = hostelList[0];
          setDestination({
            resolved: true,
            hostel: firstH,
            block: firstH.blocks?.[0] || null,
            location: firstH.inventoryLocationId || null,
            roomNumber: '',
          });
          setDeliveryHostelId(firstH._id);
        }
      }
    } catch (err) {
      console.warn('Destination resolution fallback:', err.message);
    }
  }, [setDeliveryHostelId]);

  // 2. Fetch Categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await axios.get('/api/minuteman/categories');
        setCategories(data || []);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };

    fetchDestination();
    fetchCategories();
  }, [fetchDestination]);

  // 3. Fetch Products (filtered by resolved fulfilment location & category)
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      const locationId = destination?.location?._id;
      if (locationId) {
        params.locationId = locationId;
      }
      if (selectedCategory) {
        params.categoryId = selectedCategory;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }
      if (sortBy && sortBy !== 'featured') {
        params.sort = sortBy;
      }

      const { data } = await axios.get('/api/minuteman/products', { params });
      const productList = data?.products || (Array.isArray(data) ? data : []);
      setProducts(productList);
    } catch (err) {
      setError('Unable to load products from Minute Man store. Please try again.');
      toast.error('Failed to load Minute Man catalogue');
    } finally {
      setLoading(false);
    }
  }, [destination, selectedCategory, searchQuery, sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Handle destination update from modal
  const handleDestinationUpdated = (newDest) => {
    setDestination(newDest);
    if (newDest.hostel?._id) {
      setDeliveryHostelId(newDest.hostel._id);
    }
  };

  const getProductCartQty = (prodId) => {
    const item = cartItems.find((ci) => ci.productId === prodId);
    return item ? item.quantity : 0;
  };

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] pb-28">
      {/* 1. TOP UTILITY BAR (CAMPUS CANTEEN NAV + DESTINATION CHIP) */}
      <div className="bg-[#101710] border-b border-[#263323] px-4 sm:px-6 lg:px-8 py-2.5 text-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link 
              to="/student/shops" 
              className="text-[#929B90] hover:text-[#8FFF00] flex items-center gap-1.5 font-medium transition"
            >
              <UtensilsCrossed className="w-3.5 h-3.5" /> Back to Campus Canteens
            </Link>
            <span className="text-[#263323]">|</span>
            <span className="text-[#B1B9AF] hidden sm:inline">Residential Convenience Delivery</span>
          </div>

          {/* Destination Selector Pill */}
          <button
            type="button"
            onClick={() => setIsDestinationModalOpen(true)}
            className="inline-flex items-center gap-2 bg-[#151F15] hover:bg-[#1C291C] px-3 py-1.5 rounded-full border border-[#8FFF00]/30 text-xs text-[#F5F7F2] transition group"
          >
            <MapPin className="w-3.5 h-3.5 text-[#8FFF00] group-hover:scale-110 transition-transform" />
            <span className="text-[#929B90]">Delivering to:</span>
            <span className="font-bold text-[#8FFF00]">
              {destination?.hostel?.name || 'Select Hostel'}
              {destination?.block?.name ? `, ${destination.block.name}` : ''}
              {destination?.roomNumber ? ` (Room ${destination.roomNumber})` : ''}
            </span>
            <ChevronDown className="w-3 h-3 text-[#929B90]" />
          </button>
        </div>
      </div>

      {/* 2. HERO BANNER */}
      <section className="relative overflow-hidden border-b border-[#263323] bg-gradient-to-b from-[#101710] to-[#050705] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 text-center md:text-left max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#151F15] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-black uppercase tracking-wider shadow-[0_0_15px_rgba(143,255,0,0.15)]">
              <Zap className="w-3.5 h-3.5 fill-[#8FFF00]" /> Minute Man
            </div>
            <h1 className="font-display font-black text-3xl sm:text-5xl text-[#F5F7F2] tracking-tight leading-tight">
              Need it? <br className="hidden sm:inline" />
              <span className="text-[#8FFF00]">Get it in a Minute.</span>
            </h1>
            <p className="text-sm font-semibold text-[#8FFF00]">Your hostel essentials, delivered.</p>
            <p className="text-xs sm:text-sm text-[#B1B9AF] leading-relaxed">
              Packaged snacks, beverages, breakfast items, instant noodles, and everyday essentials delivered straight to your hostel room door by peer student delivery partners.
            </p>
          </div>

          {/* Quick Hub Status Card */}
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-5 space-y-3.5 shadow-2xl max-w-sm w-full">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#151F15] border border-[#8FFF00]/30 flex items-center justify-center text-[#8FFF00] shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-[#F5F7F2]">Room Doorstep Drop</h4>
                <p className="text-[11px] text-[#929B90]">Verified with 4-Digit Student OTP</p>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-[#B1B9AF] pt-3 border-t border-[#263323]">
              <div className="flex justify-between">
                <span>Assigned Hub:</span>
                <span className="font-bold text-[#8FFF00]">
                  {destination?.location?.name || 'Local Fulfilment Depot'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Inventory Status:</span>
                <span className="font-bold text-[#F5F7F2]">Live Hub Stock</span>
              </div>
            </div>

            <button
              onClick={() => setIsDestinationModalOpen(true)}
              className="w-full bg-[#151F15] hover:bg-[#1B271B] border border-[#263323] py-2 rounded-xl text-xs font-bold text-[#8FFF00] transition text-center"
            >
              Change Destination Hostel
            </button>
          </div>
        </div>
      </section>

      {/* 3. MAIN BROWSING & FILTERS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Search, Category, and Sort Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#929B90] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search chips, noodles, beverages, toiletries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#101710] border border-[#263323] focus:border-[#8FFF00] rounded-2xl pl-10 pr-4 py-2.5 text-xs text-[#F5F7F2] outline-none shadow-lg transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#929B90] hover:text-[#F5F7F2]"
              >
                Clear
              </button>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-[#929B90]" />
            <span className="text-xs text-[#929B90]">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#101710] border border-[#263323] focus:border-[#8FFF00] rounded-xl px-3 py-2 text-xs text-[#F5F7F2] outline-none cursor-pointer"
            >
              <option value="featured">Recommended & Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Dynamic Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCategory === ''
                ? 'bg-[#8FFF00] text-[#050705] shadow-[0_0_15px_rgba(143,255,0,0.3)]'
                : 'bg-[#101710] text-[#B1B9AF] border border-[#263323] hover:text-[#F5F7F2]'
            }`}
          >
            All Essentials
          </button>
          {categories.map((cat) => {
            const IconComponent = CATEGORY_ICONS[cat.icon] || ShoppingBag;
            const isSelected = selectedCategory === cat._id;
            return (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(cat._id)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                  isSelected
                    ? 'bg-[#8FFF00] text-[#050705] shadow-[0_0_15px_rgba(143,255,0,0.3)]'
                    : 'bg-[#101710] text-[#B1B9AF] border border-[#263323] hover:text-[#F5F7F2]'
                }`}
              >
                <IconComponent className="w-3.5 h-3.5" />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* 4. PRODUCTS GRID OR LOADING / ERROR / EMPTY STATES */}
        {loading ? (
          /* Loading Skeletons */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="bg-[#101710] border border-[#263323] rounded-3xl p-4 space-y-3 animate-pulse">
                <div className="aspect-square rounded-2xl bg-[#151F15]"></div>
                <div className="h-3 bg-[#151F15] rounded w-1/3"></div>
                <div className="h-4 bg-[#151F15] rounded w-3/4"></div>
                <div className="h-3 bg-[#151F15] rounded w-1/2"></div>
                <div className="flex justify-between items-center pt-2">
                  <div className="h-5 bg-[#151F15] rounded w-1/4"></div>
                  <div className="h-8 bg-[#151F15] rounded-xl w-16"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          /* Error State */
          <div className="py-20 text-center space-y-4 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-[#FF5555]/10 border border-[#FF5555]/30 flex items-center justify-center mx-auto text-[#FF5555]">
              <Info className="w-6 h-6" />
            </div>
            <h3 className="font-display font-bold text-lg text-[#F5F7F2]">Error Loading Products</h3>
            <p className="text-xs text-[#B1B9AF]">{error}</p>
            <button
              onClick={fetchProducts}
              className="btn-lime px-5 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Catalogue
            </button>
          </div>
        ) : products.length === 0 ? (
          /* Empty State */
          <div className="py-20 text-center space-y-4 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-3xl bg-[#101710] border border-[#263323] flex items-center justify-center mx-auto text-[#929B90]">
              <ShoppingBag className="w-7 h-7 opacity-40" />
            </div>
            <h3 className="font-display font-bold text-base text-[#F5F7F2]">No Products Available</h3>
            <p className="text-xs text-[#B1B9AF]">
              {searchQuery
                ? `No products match "${searchQuery}". Try a different keyword.`
                : 'No items currently in stock for this category at your assigned hostel hub.'}
            </p>
            {selectedCategory && (
              <button
                onClick={() => setSelectedCategory('')}
                className="text-xs text-[#8FFF00] font-bold hover:underline"
              >
                Clear Category Filter
              </button>
            )}
          </div>
        ) : (
          /* Product Grid */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((prod) => {
              const availableStock = prod.availableStock !== undefined ? prod.availableStock : 0;
              const isOutOfStock = availableStock <= 0;
              const isLowStock = availableStock > 0 && availableStock <= (prod.lowStockThreshold || 5);
              const inCartQty = getProductCartQty(prod._id);

              return (
                <div
                  key={prod._id}
                  onClick={() => setSelectedProductForModal(prod)}
                  className="bg-[#101710] border border-[#263323] rounded-3xl p-4 flex flex-col justify-between space-y-3 shadow-xl hover:border-[#8FFF00]/40 transition-all cursor-pointer group"
                >
                  <div className="space-y-3">
                    {/* Image with Stock Badge */}
                    <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#151F15] border border-[#263323]">
                      <img
                        src={prod.image || 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400'}
                        alt={prod.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400';
                        }}
                      />

                      <div className="absolute top-2.5 left-2.5">
                        {isOutOfStock ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#FF5555] text-white shadow-md">
                            Out of Stock
                          </span>
                        ) : isLowStock ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#FFB547] text-[#050705] shadow-md">
                            Only {availableStock} Left
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#151F15]/90 text-[#8FFF00] border border-[#8FFF00]/40 backdrop-blur-sm">
                            In Stock
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[#929B90]">
                        <span className="uppercase font-bold tracking-wider truncate">
                          {prod.categoryId?.name || 'Essential'}
                        </span>
                        {prod.packageSize && (
                          <span className="shrink-0">{prod.packageSize}</span>
                        )}
                      </div>

                      <h3 className="font-display font-bold text-sm text-[#F5F7F2] line-clamp-2 leading-tight group-hover:text-[#8FFF00] transition-colors">
                        {prod.name}
                      </h3>

                      {prod.brand && (
                        <p className="text-[10px] text-[#929B90] line-clamp-1">Brand: {prod.brand}</p>
                      )}
                    </div>
                  </div>

                  {/* Pricing and Action */}
                  <div 
                    className="flex items-center justify-between pt-2 border-t border-[#263323]"
                    onClick={(e) => e.stopPropagation()} // Prevent card modal open when clicking button directly
                  >
                    <div>
                      <span className="font-display font-black text-base text-[#8FFF00]">
                        ₹{formatPrice(prod)}
                      </span>
                      <span className="text-[10px] text-[#929B90] block">/ {prod.unit || 'unit'}</span>
                    </div>

                    {/* Add to Bag or Quantity Control */}
                    {inCartQty > 0 ? (
                      <div className="flex items-center gap-1.5 bg-[#151F15] border border-[#8FFF00]/40 rounded-xl px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(prod._id, inCartQty - 1)}
                          className="p-1 text-[#929B90] hover:text-[#FF5555] transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono font-bold text-xs text-[#F5F7F2] px-1">{inCartQty}</span>
                        <button
                          type="button"
                          disabled={inCartQty >= availableStock}
                          onClick={() => updateQuantity(prod._id, inCartQty + 1)}
                          className="p-1 text-[#929B90] hover:text-[#8FFF00] disabled:opacity-30 transition"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(prod, 1)}
                        disabled={isOutOfStock}
                        className="btn-lime px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 transition-transform"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. FLOATING CART BAR (WHEN ITEMS IN BAG) */}
      {cartCount > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-40">
          <Link
            to="/minuteman/cart"
            className="w-full bg-[#101710] border-2 border-[#8FFF00] hover:bg-[#151F15] rounded-3xl p-4 shadow-[0_0_30px_rgba(143,255,0,0.3)] flex items-center justify-between text-[#F5F7F2] transition group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#8FFF00] text-[#050705] flex items-center justify-center font-black text-sm">
                {cartCount}
              </div>
              <div>
                <p className="font-bold text-xs text-[#F5F7F2]">{cartCount} items in Minute Bag</p>
                <p className="text-[10px] text-[#8FFF00]">Ready for Room Delivery</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono font-black text-base text-[#8FFF00]">₹{cartSubtotal}</span>
              <div className="btn-lime px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                View Bag →
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* 6. MODALS */}
      <ProductDetailModal
        product={selectedProductForModal}
        isOpen={Boolean(selectedProductForModal)}
        onClose={() => setSelectedProductForModal(null)}
        onAddToCart={addToCart}
        destinationHubName={destination?.location?.name}
      />

      <DestinationModal
        isOpen={isDestinationModalOpen}
        onClose={() => setIsDestinationModalOpen(false)}
        currentDestination={destination}
        onDestinationUpdated={handleDestinationUpdated}
      />
    </div>
  );
};

export default MinuteManHome;
