import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Clock, Search, MapPin, ChevronRight, Package, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';

const ShopList = () => {
  const { user } = useAuth();
  const [shops, setShops] = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFoodCourt, setSelectedFoodCourt] = useState('All');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [shopsRes, ordersRes] = await Promise.all([
          axios.get('/api/shops'),
          axios.get('/api/orders/my-orders')
        ]);
        setShops(shopsRes.data);
        
        const active = ordersRes.data.filter(o => 
          ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)
        );
        setActiveOrders(active);
      } catch (error) {
        console.error('Error fetching data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="p-12 flex justify-center items-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
    </div>
  );

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const name = user?.name?.split(' ')[0] || 'Guest';

  // Extract unique food courts
  const foodCourts = Array.from(new Set(shops.map(shop => shop.foodCourtId?.name || 'Main Campus')));
  
  // Create food court summary data
  const foodCourtData = foodCourts.map(fcName => {
    const fcShops = shops.filter(shop => (shop.foodCourtId?.name || 'Main Campus') === fcName);
    const isOpen = fcShops.some(s => s.isOpen); // Court is "open" if any shop is open
    return {
      name: fcName,
      outletCount: fcShops.length,
      isOpen
    };
  });

  const filteredShops = shops.filter(shop => {
    const matchesSearch = shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          shop.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCourt = selectedFoodCourt === 'All' || (shop.foodCourtId?.name || 'Main Campus') === selectedFoodCourt;
    return matchesSearch && matchesCourt;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Dashboard Header */}
      <div className="mb-10">
        <h1 className="text-4xl font-black text-gray-900 mb-2 tracking-tight">
          {getGreeting()}, {name} 👋
        </h1>
        <p className="text-xl text-gray-500 font-medium mb-4">What are you craving today?</p>
        <div className="flex items-center text-primary font-medium bg-blue-50 w-max px-3 py-1.5 rounded-full text-sm">
          <MapPin className="w-4 h-4 mr-1.5" /> Demo University
        </div>
      </div>

      {/* Active Orders Banner */}
      {activeOrders.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 bg-gray-900 rounded-3xl p-6 md:p-8 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 overflow-hidden relative"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/30 blur-3xl rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          
          <div className="flex items-center gap-6 relative z-10">
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
              <Package className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <span className="text-blue-400 font-bold text-sm tracking-wider uppercase mb-1 block">Live Tracker</span>
              <h3 className="font-black text-2xl md:text-3xl">You have {activeOrders.length} active order{activeOrders.length > 1 ? 's' : ''}</h3>
            </div>
          </div>
          <Link to="/student/orders" className="relative z-10 bg-primary hover:bg-primary-dark text-white px-8 py-4 rounded-full font-bold shadow-lg transition-all flex items-center justify-center gap-2 w-full md:w-auto hover:-translate-y-1">
            Track Order <ChevronRight className="w-5 h-5" />
          </Link>
        </motion.div>
      )}

      {/* Search Bar */}
      <div className="mb-12 relative max-w-2xl">
        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
          <Search className="h-6 w-6 text-gray-400" />
        </div>
        <input
          type="text"
          className="w-full pl-14 pr-6 py-5 text-lg rounded-full shadow-sm border border-gray-100 bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all"
          placeholder="Search food, outlets or dishes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Food Courts Section */}
      <div className="mb-16">
        <h2 className="text-2xl font-black text-gray-900 mb-6">Food Courts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div 
            onClick={() => setSelectedFoodCourt('All')}
            className={`cursor-pointer rounded-3xl p-6 border-2 transition-all ${selectedFoodCourt === 'All' ? 'border-primary bg-blue-50 shadow-md' : 'border-gray-100 bg-white hover:border-blue-200'}`}
          >
            <div className="flex justify-between items-start mb-12">
              <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
                <Building2 className={`w-6 h-6 ${selectedFoodCourt === 'All' ? 'text-primary' : 'text-gray-500'}`} />
              </div>
              <span className="bg-gray-100 text-gray-600 font-bold px-3 py-1 rounded-full text-sm">
                All Outlets
              </span>
            </div>
            <div>
              <h3 className="text-2xl font-black text-gray-900 mb-1">Entire Campus</h3>
              <div className="flex items-center text-gray-500 font-medium text-sm">
                View all available options
              </div>
            </div>
          </div>

          {foodCourtData.map(fc => (
            <div 
              key={fc.name}
              onClick={() => setSelectedFoodCourt(fc.name)}
              className={`cursor-pointer rounded-3xl p-6 border-2 transition-all ${selectedFoodCourt === fc.name ? 'border-primary bg-blue-50 shadow-md' : 'border-gray-100 bg-white hover:border-blue-200'}`}
            >
              <div className="flex justify-between items-start mb-12">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <Building2 className={`w-6 h-6 ${selectedFoodCourt === fc.name ? 'text-primary' : 'text-blue-500'}`} />
                </div>
                <span className={`font-bold px-3 py-1 rounded-full text-sm flex items-center gap-1.5 ${fc.isOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  <span className={`w-2 h-2 rounded-full ${fc.isOpen ? 'bg-green-500' : 'bg-red-500'}`}></span>
                  {fc.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
              <div>
                <h3 className="text-2xl font-black text-gray-900 mb-1">{fc.name}</h3>
                <div className="flex items-center text-gray-500 font-medium text-sm">
                  {fc.outletCount} Food Outlets
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Outlets List */}
      <div>
        <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center justify-between">
          <span>{selectedFoodCourt === 'All' ? 'All Outlets' : `Outlets in ${selectedFoodCourt}`}</span>
          <span className="text-sm font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{filteredShops.length}</span>
        </h2>
        
        {filteredShops.length === 0 ? (
          <div className="bg-gray-50 rounded-3xl p-16 text-center border border-gray-100">
            <Search className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p className="text-xl font-bold text-gray-500">No outlets found matching "{searchQuery}"</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <AnimatePresence>
              {filteredShops.map((shop) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  key={shop._id}
                >
                  <Link to={`/student/shop/${shop._id}`} className="block h-full outline-none focus-visible:ring-4 focus-visible:ring-primary/20 rounded-3xl">
                    <div className="bg-white rounded-3xl h-full border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 group overflow-hidden flex flex-col">
                      <div className="h-56 overflow-hidden relative">
                        <img 
                          src={shop.image} 
                          alt={shop.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60"></div>
                        
                        {!shop.isOpen && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                            <span className="bg-red-500 text-white px-5 py-2 rounded-full text-sm font-black tracking-widest uppercase shadow-xl">Closed</span>
                          </div>
                        )}
                        
                        {shop.isOpen && (
                          <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm px-4 py-1.5 rounded-full flex items-center gap-2 shadow-sm">
                            <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
                            <span className="text-xs font-black text-gray-900 tracking-wide uppercase">Open</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="p-6 flex flex-col flex-grow">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-2xl font-black text-gray-900 group-hover:text-primary transition-colors">{shop.name}</h3>
                        </div>
                        <p className="text-gray-500 text-sm mb-6 line-clamp-2 leading-relaxed font-medium">{shop.description || 'Delicious meals available now.'}</p>
                        
                        <div className="flex items-center justify-between mt-auto pt-5 border-t border-gray-100">
                          <div className="flex items-center text-sm text-gray-600 font-bold bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-100">
                            <Clock className="w-4 h-4 mr-1.5 text-orange-500" />
                            ~{shop.estimatedPreparationTime} min
                          </div>
                          <div className="font-bold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                            View Menu <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopList;
