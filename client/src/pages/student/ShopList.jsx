import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Clock, Search, MapPin, ChevronRight, Package, Building2, UtensilsCrossed, Sparkles, Zap, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const DEFAULT_SHOPS = [
  {
    _id: 'nescafe-campus',
    name: 'NesCafe',
    foodCourtId: { name: 'Campus Café' },
    description: 'Artisanal hot & cold coffees, signature sandwiches, fresh pastas, loaded fries, and krushers.',
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 10,
    rating: '4.8',
    isOpen: true
  },
  {
    _id: 'kitchen-ette-campus',
    name: 'Kitchen Ette',
    foodCourtId: { name: 'Campus Café' },
    description: 'Authentic homestyle North Indian thalis, stuffed tawa paranthas, and rich gravies.',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 12,
    rating: '4.7',
    isOpen: true
  },
  {
    _id: 'soya-chaap-apt',
    name: 'Soya Chaap Amritsari Kulcha',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Tandoori malai chaap, Amritsari chur chur kulchas, spicy rolls, and rich gravies.',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 15,
    rating: '4.9',
    isOpen: true
  },
  {
    _id: 'south-city-apt',
    name: 'South City Café',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Traditional South Indian dosas, ghee podi idlis, crispy vadas, and filter coffee.',
    image: 'https://images.unsplash.com/photo-1610192773928-86641e7f34ad?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 8,
    rating: '4.8',
    isOpen: true
  },
  {
    _id: 'basant-icecream-apt',
    name: 'Basant Ice Cream',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Legendary Punjab ice creams, thick sundaes, royal kulfis, and rabri falooda.',
    image: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 5,
    rating: '4.9',
    isOpen: true
  },
  {
    _id: 'protein-house-campus',
    name: 'Protein House',
    foodCourtId: { name: 'Campus Café' },
    description: 'High-protein fitness meals, wholesome tofu subs, hearty salads, and clean shakes.',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 10,
    rating: '4.6',
    isOpen: true
  },
  {
    _id: 'nand-juice-campus',
    name: 'Nand Juice',
    foodCourtId: { name: 'Campus Café' },
    description: '100% fresh cold-pressed seasonal juices, fruit platters, and thick milkshakes.',
    image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 6,
    rating: '4.7',
    isOpen: true
  },
  {
    _id: 'chai-sutta-campus',
    name: 'Chai Sutta Bar',
    foodCourtId: { name: 'Campus Café' },
    description: 'Famous aromatic kulhad chai varieties, toasted bun maska, and peri-peri snacks.',
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600',
    estimatedPreparationTime: 5,
    rating: '4.8',
    isOpen: true
  }
].map((shop) => ({ ...shop, isShowcaseOnly: true, isOrderable: false }));

const ShopList = () => {
  const { user } = useAuth();
  const [shops, setShops] = useState(DEFAULT_SHOPS);
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFoodCourt, setSelectedFoodCourt] = useState('All');

  useEffect(() => {
    let isMounted = true;

    const fetchShops = async () => {
      try {
        const { data } = await axios.get('/api/shops');
        if (isMounted && data && data.length > 0) {
          setShops(data);
        }
      } catch (error) {
        console.warn('Using default shops cache');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem('eatlays_token');
        if (token) {
          const { data } = await axios.get('/api/orders/my-orders');
          if (isMounted && data && Array.isArray(data)) {
            const active = data.filter(o => 
              ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)
            );
            setActiveOrders(active);
          }
        }
      } catch (error) {
        // Silent catch so it never delays page load
      }
    };

    fetchShops();
    fetchOrders();

    return () => { isMounted = false; };
  }, []);

  if (loading) return (
    <div className="p-16 flex justify-center items-center min-h-[50vh] bg-[#050705]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8FFF00] border-t-transparent"></div>
    </div>
  );

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const name = user?.name?.split(' ')[0] || 'Diner';

  // Extract unique food courts
  const foodCourts = Array.from(new Set(shops.map(shop => shop.foodCourtId?.name || 'Campus Café')));
  
  const foodCourtData = foodCourts.map(fcName => {
    const fcShops = shops.filter(shop => (shop.foodCourtId?.name || 'Campus Café') === fcName);
    const isOpen = fcShops.some(s => s.isOpen);
    return {
      name: fcName,
      outletCount: fcShops.length,
      isOpen
    };
  });

  const filteredShops = shops.filter(shop => {
    const matchesSearch = shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          shop.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCourt = selectedFoodCourt === 'All' || (shop.foodCourtId?.name || 'Campus Café') === selectedFoodCourt;
    return matchesSearch && matchesCourt;
  });

  return (
    <div className="min-h-screen bg-[#050705] text-[#F5F7F2] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* Minute Man Hostel Delivery Banner */}
        <div className="bg-gradient-to-r from-[#101710] via-[#151F15] to-[#101710] border border-[#8FFF00]/40 rounded-3xl p-5 sm:p-6 shadow-[0_0_25px_rgba(143,255,0,0.12)] flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 rounded-2xl bg-[#151F15] border border-[#8FFF00]/40 flex items-center justify-center text-[#8FFF00] shrink-0">
              <Zap className="w-6 h-6 fill-[#8FFF00]" />
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <span className="font-display font-black text-lg text-[#F5F7F2]">Minute Man</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#8FFF00] text-[#050705]">
                  Need it? Get it in a Minute.
                </span>
              </div>
              <p className="text-xs text-[#8FFF00] font-bold mt-0.5">Your hostel essentials, delivered.</p>
              <p className="text-[11px] text-[#B1B9AF]">Packaged snacks, beverages & essentials delivered right to your hostel room.</p>
            </div>
          </div>
          <Link
            to="/minuteman"
            className="btn-lime px-5 py-2.5 rounded-xl font-black text-xs inline-flex items-center gap-2 whitespace-nowrap shadow-md hover:scale-105 transition-transform"
          >
            Open Minute Man Store <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        
        {/* Dashboard Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#263323]">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101710] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-bold uppercase tracking-wider mb-2.5">
              <MapPin className="w-3.5 h-3.5 text-[#8FFF00]" /> Campus Dining Outlets
            </span>
            <h1 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
              {getGreeting()}, {name} 👋
            </h1>
            <p className="text-sm sm:text-base text-[#B1B9AF] font-normal mt-1.5">
              Select an outlet to explore live menus and pre-order for counter pickup.
            </p>
          </div>

          {/* Search Input */}
          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-[#929B90] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className="w-full pl-10 pr-4 py-2.5 bg-[#101710] border border-[#263323] rounded-xl text-xs font-medium text-[#F5F7F2] placeholder-[#929B90] focus:outline-none focus:border-[#8FFF00]"
              placeholder="Search food or outlets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Active Orders Banner */}
        {activeOrders.length > 0 && (
          <div className="bg-[#101710] border border-[#1B261B] rounded-2xl p-6 text-white shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#8FFF00]/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-[#151F15] border border-[#1B261B] text-[#8FFF00] flex items-center justify-center font-black shadow-inner shrink-0">
                <Package className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-[#8FFF00] text-xs font-bold uppercase tracking-wider block">Live Kitchen Tracking</span>
                <h3 className="font-display font-black text-xl sm:text-2xl text-[#F5F7F2]">
                  You have {activeOrders.length} active order{activeOrders.length > 1 ? 's' : ''} in queue!
                </h3>
                <p className="text-xs text-[#B1B9AF] mt-0.5">
                  Latest Pickup PIN: <span className="font-mono font-bold text-[#8FFF00] bg-[#050705] px-2 py-0.5 rounded border border-[#263323]">{activeOrders[0].orderNumber?.slice(-4) || '4291'}</span>
                </p>
              </div>
            </div>

            <Link
              to={`/student/order/${activeOrders[0]._id}`}
              className="btn-lime px-6 py-3 rounded-xl font-bold text-xs sm:text-sm shrink-0 w-full sm:w-auto text-center relative z-10 shadow-[0_2px_12px_rgba(143, 255, 0,0.3)]"
            >
              Track Live Status →
            </Link>
          </div>
        )}

        {/* Food Courts Filter Chips */}
        <div>
          <h2 className="font-display font-bold text-lg text-[#F5F7F2] mb-3">
            Campus Dining Zones
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => setSelectedFoodCourt('All')}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                selectedFoodCourt === 'All'
                  ? 'bg-[#8FFF00] text-[#050705] border-[#8FFF00] shadow-[0_0_12px_rgba(143, 255, 0,0.3)]'
                  : 'bg-[#101710] text-[#B1B9AF] hover:text-[#F5F7F2] border-[#263323]'
              }`}
            >
              All Outlets ({shops.length})
            </button>

            {foodCourtData.map(fc => (
              <button
                key={fc.name}
                onClick={() => setSelectedFoodCourt(fc.name)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                  selectedFoodCourt === fc.name
                    ? 'bg-[#8FFF00] text-[#050705] border-[#8FFF00] shadow-[0_0_12px_rgba(143, 255, 0,0.3)]'
                    : 'bg-[#101710] text-[#B1B9AF] hover:text-[#F5F7F2] border-[#263323]'
                }`}
              >
                <span>{fc.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  selectedFoodCourt === fc.name ? 'bg-[#050705]/20 text-[#050705]' : 'bg-[#151F15] text-[#B1B9AF]'
                }`}>{fc.outletCount}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Outlets Grid */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display font-black text-2xl text-[#F5F7F2]">
              {selectedFoodCourt === 'All' ? 'Campus Food Outlets' : `Outlets in ${selectedFoodCourt}`}
            </h2>
            <span className="text-xs font-bold text-[#929B90] bg-[#101710] border border-[#263323] px-3 py-1 rounded-full">
              {filteredShops.length} available
            </span>
          </div>

          {filteredShops.length === 0 ? (
            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-12 text-center shadow-lg">
              <Search className="w-10 h-10 mx-auto text-[#929B90] mb-3" />
              <p className="font-bold text-[#B1B9AF]">No outlets found matching "{searchQuery}"</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredShops.map((shop) => (
                <div
                  key={shop._id}
                  className="bg-[#101710] border border-[#263323] rounded-2xl overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.35)] hover:border-[#8FFF00]/50 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
                >
                  <div>
                    {/* Image Container with Open Badge */}
                    <div className="h-44 relative overflow-hidden bg-[#151F15]">
                      <img 
                        src={shop.image || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=600'} 
                        alt={shop.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#101710] via-transparent to-black/40"></div>
                      
                      <div className="absolute top-3 right-3">
                        <span className={shop.isOpen ? "badge-open" : "inline-flex items-center gap-1.5 bg-[#FF5555]/15 text-[#FF5555] border border-[#FF5555]/40 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase"}>
                          {shop.isOpen ? "OPEN" : "CLOSED"}
                        </span>
                      </div>

                      <div className="absolute bottom-3 left-3 flex items-center gap-2">
                        <span className="bg-[#050705]/80 backdrop-blur-md text-[11px] font-semibold text-[#F5F7F2] px-2.5 py-0.5 rounded-full border border-[#263323]">
                          ★ {shop.rating || '4.8'}
                        </span>
                        {shop.isShowcaseOnly && (
                          <span className="bg-[#050705]/85 backdrop-blur-md text-[10px] font-bold uppercase text-[#8FFF00] px-2 py-0.5 rounded-full border border-[#8FFF00]/35">
                            Showcase
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Body Content */}
                    <div className="p-5 space-y-2">
                      <h3 className="font-display font-bold text-base text-[#F5F7F2] leading-snug line-clamp-1 group-hover:text-[#8FFF00] transition-colors">
                        {shop.name}
                      </h3>

                      <p className="text-xs text-[#929B90] flex items-center gap-1 line-clamp-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#8FFF00] shrink-0" />
                        {shop.foodCourtId?.name || 'Campus Café'}
                      </p>

                      <p className="text-xs text-[#B1B9AF] line-clamp-2 leading-relaxed pt-1 font-normal">
                        {shop.description || 'Fresh campus dining specials, quick-fire prep, and counter pickup.'}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Row */}
                  <div className="p-5 pt-0 flex items-center justify-between border-t border-[#263323] mt-2">
                    <span className="text-xs font-semibold text-[#929B90] flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#8FFF00]" /> ~{shop.estimatedPreparationTime || 10} mins
                    </span>

                    <Link
                      to={`/student/shop/${shop._id}`}
                      className="btn-lime text-xs font-bold px-4 py-2 rounded-xl shadow-[0_2px_8px_rgba(143, 255, 0,0.2)]"
                    >
                      View Menu →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopList;
