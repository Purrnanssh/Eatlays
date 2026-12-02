import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  UtensilsCrossed, 
  ArrowRight, 
  MapPin, 
  CheckCircle2, 
  Sparkles,
  GraduationCap,
  Store,
  Shield,
  Clock,
  Flame,
  ChefHat,
  ShoppingBag,
  Plus,
  TrendingUp,
  BarChart3,
  Layers,
  Smartphone,
  ChevronRight,
  ShieldCheck,
  Check,
  Zap
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import toast from 'react-hot-toast';

const DEFAULT_OUTLETS = [
  {
    id: 'nescafe',
    name: 'NesCafe',
    location: 'Campus Café, Central Block',
    description: 'Artisanal hot & cold coffees, signature sandwiches, fresh pastas, loaded fries, and krushers.',
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=600',
    itemCount: 89,
    prepTime: '8-10 min',
    rating: '4.8',
    isOpen: true
  },
  {
    id: 'soya-chaap',
    name: 'Soya Chaap Amritsari Kulcha',
    location: 'Apartment Food Courts, Wing A',
    description: 'Tandoori malai chaap, Amritsari chur chur kulchas, spicy rolls, and rich butter gravies.',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=80&w=600',
    itemCount: 83,
    prepTime: '12-15 min',
    rating: '4.9',
    isOpen: true
  },
  {
    id: 'south-city',
    name: 'South City Café',
    location: 'Apartment Food Courts, Wing B',
    description: 'Traditional South Indian dosas, ghee podi idlis, crispy vadas, and authentic filter coffee.',
    image: 'https://images.unsplash.com/photo-1610192773928-86641e7f34ad?auto=format&fit=crop&q=80&w=600',
    itemCount: 35,
    prepTime: '6-8 min',
    rating: '4.7',
    isOpen: true
  },
  {
    id: 'kitchen-ette',
    name: 'Kitchen Ette',
    location: 'Campus Café, Food Court',
    description: 'Authentic homestyle North Indian thalis, stuffed tawa paranthas, and rich gravies.',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=600',
    itemCount: 34,
    prepTime: '10-12 min',
    rating: '4.6',
    isOpen: true
  }
];

const FOOD_SHOWCASE = [
  // Burgers
  {
    id: 'food_1',
    category: 'Burgers',
    name: 'Maharaja Burger',
    outlet: 'NesCafe',
    price: 100,
    prepTime: '8 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_2',
    category: 'Burgers',
    name: 'Schezwan Cheese Burger',
    outlet: 'NesCafe',
    price: 70,
    prepTime: '6 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=600',
  },
  // Pizza
  {
    id: 'food_3',
    category: 'Pizza',
    name: 'Farmhouse Veggie Pizza',
    outlet: 'Oven Express',
    price: 160,
    prepTime: '12 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_4',
    category: 'Pizza',
    name: 'Peppy Paneer Pizza',
    outlet: 'Oven Express',
    price: 180,
    prepTime: '12 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1579697096985-41fe1430e58f?auto=format&fit=crop&q=80&w=600',
  },
  // Maggi
  {
    id: 'food_5',
    category: 'Maggi',
    name: 'Special Masala Maggi',
    outlet: 'NesCafe',
    price: 65,
    prepTime: '5 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1612929633738-8fe01f7c81d6?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_6',
    category: 'Maggi',
    name: 'Double Cheese Maggi',
    outlet: 'Chai Sutta Bar',
    price: 75,
    prepTime: '6 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1612929633738-8fe01f7c81d6?auto=format&fit=crop&q=80&w=600',
  },
  // Sandwiches
  {
    id: 'food_7',
    category: 'Sandwiches',
    name: 'Chipotle Paneer Sandwich (with Fries)',
    outlet: 'NesCafe',
    price: 140,
    prepTime: '8 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_8',
    category: 'Sandwiches',
    name: 'Paneer Makhni Sandwich',
    outlet: 'NesCafe',
    price: 110,
    prepTime: '7 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&q=80&w=600',
  },
  // Dosa
  {
    id: 'food_9',
    category: 'Dosa',
    name: 'Butter Masala Dosa',
    outlet: 'South City Café',
    price: 65,
    prepTime: '8 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_10',
    category: 'Dosa',
    name: 'Mysore Masala Dosa',
    outlet: 'South City Café',
    price: 75,
    prepTime: '8 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1610192773928-86641e7f34ad?auto=format&fit=crop&q=80&w=600',
  },
  // Rolls
  {
    id: 'food_11',
    category: 'Rolls',
    name: 'Classic Paneer Kathi Roll',
    outlet: 'Kathi Roll',
    price: 90,
    prepTime: '8 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_12',
    category: 'Rolls',
    name: 'Tandoori Malai Chaap',
    outlet: 'Soya Chaap Amritsari Kulcha',
    price: 110,
    prepTime: '10 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=80&w=600',
  },
  // Beverages
  {
    id: 'food_13',
    category: 'Beverages',
    name: 'Classic Cold Coffee (with Ice Cream)',
    outlet: 'NesCafe',
    price: 90,
    prepTime: '4 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_14',
    category: 'Beverages',
    name: 'Adrak Chai (Kulhad)',
    outlet: 'Chai Sutta Bar',
    price: 20,
    prepTime: '3 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_15',
    category: 'Beverages',
    name: 'Fresh Mosambi Juice',
    outlet: 'Nand Juice',
    price: 60,
    prepTime: '5 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=80&w=600',
  },
  // Desserts
  {
    id: 'food_16',
    category: 'Desserts',
    name: 'Belgian Chocolate Waffle',
    outlet: 'Belgian Waffle',
    price: 120,
    prepTime: '7 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'food_17',
    category: 'Desserts',
    name: 'Royal Kulfi Falooda',
    outlet: 'Basant Ice Cream',
    price: 80,
    prepTime: '3 mins',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&q=80&w=600',
  }
];

const FOOD_CATEGORIES = ['All', 'Burgers', 'Pizza', 'Maggi', 'Sandwiches', 'Dosa', 'Rolls', 'Beverages', 'Desserts'];

const Home = () => {
  const { user, login } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [outlets, setOutlets] = useState(DEFAULT_OUTLETS);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [switchingUser, setSwitchingUser] = useState(false);
  const [partnerModal, setPartnerModal] = useState(false);

  useEffect(() => {
    // Fetch real outlets from server, fallback to default outlets
    const fetchOutlets = async () => {
      try {
        const { data } = await axios.get('/api/shops');
        if (data && data.length > 0) {
          const formatted = data.slice(0, 4).map((shop, idx) => ({
            id: shop._id,
            name: shop.name || DEFAULT_OUTLETS[idx % DEFAULT_OUTLETS.length].name,
            location: shop.foodCourtId?.name ? `${shop.foodCourtId.name}, Counter ${idx + 1}` : DEFAULT_OUTLETS[idx % DEFAULT_OUTLETS.length].location,
            description: shop.description || DEFAULT_OUTLETS[idx % DEFAULT_OUTLETS.length].description,
            image: shop.image || DEFAULT_OUTLETS[idx % DEFAULT_OUTLETS.length].image,
            itemCount: 20 + (idx * 14),
            prepTime: `${8 + (idx * 2)}-${12 + (idx * 2)} min`,
            rating: '4.8',
            isOpen: shop.isOpen !== false
          }));
          setOutlets(formatted);
        }
      } catch (err) {
        console.log('Using default mock campus outlets');
      }
    };
    fetchOutlets();
  }, []);

  const handleQuickLogin = async (roleType, email, password, defaultName, redirectUrl) => {
    const resolvedPassword = password || import.meta.env.VITE_DEMO_PASSWORD || '';
    if (!resolvedPassword) {
      toast('Enter your local demo password on the Sign In page.');
      navigate(`/login?demoEmail=${encodeURIComponent(email)}`);
      return;
    }

    setSwitchingUser(true);
    try {
      await login(email, resolvedPassword);
      toast.success(`Demo Access: Switched to ${defaultName}`);
      setTimeout(() => {
        navigate(redirectUrl);
      }, 50);
    } catch (err) {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        (status === 503
          ? 'Database unavailable (503). Start MongoDB and run npm run seed:demo-accounts.'
          : 'Demo login failed. Verify demo accounts are seeded.');
      toast.error(msg);
    } finally {
      setSwitchingUser(false);
    }
  };

  const handleAddShowcaseItem = (food) => {
    toast(`Browse an open outlet menu to order "${food.name}"!`);
    navigate('/student/shops');
  };

  const filteredFood = selectedCategory === 'All' 
    ? FOOD_SHOWCASE 
    : FOOD_SHOWCASE.filter(item => item.category === selectedCategory);

  return (
    <div className="flex flex-col min-h-screen bg-[#050705] text-[#F5F7F2]">
      
      {/* 1. HERO SECTION (DARK FOREST BLACK + RESTRAINED LIME GLOW) */}
      <section className="relative bg-[#050705] text-[#F5F7F2] py-16 sm:py-20 lg:py-28 overflow-hidden border-b border-[#263323]">
        {/* Subtle radial dark-green gradient with restrained lime ambient glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[550px] bg-[#101710] rounded-full blur-[140px] pointer-events-none opacity-80"></div>
        <div className="absolute bottom-0 right-1/4 w-[450px] h-[350px] bg-[#8FFF00]/10 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* LEFT SIDE: Hero Copy */}
            <div className="lg:col-span-7 space-y-6">
              {/* Small Lime Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#101710] border border-[#8FFF00]/40 text-[#8FFF00] font-bold text-xs tracking-wider uppercase shadow-[0_0_15px_rgba(143, 255, 0,0.15)]">
                <Flame className="w-3.5 h-3.5 text-[#8FFF00]" />
                CAMPUS FOOD PRE-ORDERING PLATFORM
              </div>

              {/* Main Headline */}
              <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl text-[#F5F7F2] tracking-tight leading-[1.12]">
                Skip the Queue.<br />
                <span className="text-[#8FFF00] drop-shadow-[0_0_20px_rgba(143, 255, 0,0.3)]">Order Ahead.</span><br />
                Enjoy Your Break.
              </h1>

              {/* Supporting Text */}
              <p className="text-base sm:text-lg text-[#B1B9AF] max-w-xl leading-relaxed font-normal">
                Browse your campus canteens, order your favourite food before the rush, and collect it when it's ready. Spend your break enjoying your food, not standing in line.
              </p>

              {/* CTA Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/student/shops"
                  className="btn-lime px-7 py-3.5 text-base font-black rounded-xl inline-flex items-center gap-2 shadow-[0_4px_16px_rgba(143, 255, 0,0.3)] hover:shadow-[0_6px_28px_rgba(143, 255, 0,0.5)] active:scale-[0.98]"
                >
                  Order Ahead <ArrowRight className="w-5 h-5 text-[#050705]" />
                </Link>

                <a
                  href="#campus-outlets"
                  className="btn-secondary px-6 py-3.5 text-base font-semibold rounded-xl inline-flex items-center gap-2"
                >
                  Explore Campus Canteens
                </a>
              </div>

              {/* Below Buttons Trust Indicators */}
              <div className="pt-4 flex flex-wrap items-center gap-6 sm:gap-8 text-xs sm:text-sm text-[#B1B9AF] font-medium border-t border-[#263323]/70">
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#8FFF00]/20 flex items-center justify-center text-[#8FFF00]">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  Counter Pickup
                </span>
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#8FFF00]/20 flex items-center justify-center text-[#8FFF00]">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  Live Order Tracking
                </span>
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#8FFF00]/20 flex items-center justify-center text-[#8FFF00]">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  Zero Delivery Fees
                </span>
              </div>
            </div>

            {/* RIGHT SIDE: Floating Mobile-App-Inspired Order Preview Card */}
            <div className="lg:col-span-5 flex justify-center relative">
              {/* Subtle dark green/electric lime ambient glow behind floating card */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-[#8FFF00]/15 rounded-full blur-[90px] pointer-events-none"></div>
              
              <div className="w-full max-w-md bg-[#101710] text-[#F5F7F2] rounded-[26px] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.85)] border border-[#263323] relative hover:border-[#8FFF00]/50 transition-all duration-300">
                
                {/* Subtle lime glow accent on top edge */}
                <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-[#8FFF00]/60 to-transparent"></div>

                {/* Outlet Header */}
                <div className="flex items-center justify-between pb-4 border-b border-[#263323]">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#151F15] border border-[#1B261B] flex items-center justify-center text-[#8FFF00] shadow-inner">
                      <UtensilsCrossed className="w-5 h-5 stroke-[2.4]" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base text-[#F5F7F2] leading-tight">
                        Campus Café — NesCafe
                      </h3>
                      <p className="text-xs text-[#929B90] flex items-center gap-1 font-medium mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#8FFF00]" /> Central Academic Quad
                      </p>
                    </div>
                  </div>
                  <span className="badge-open">OPEN</span>
                </div>

                {/* Live Preparation Progress Status Box */}
                <div className="mt-4 bg-[#151F15] border border-[#263323] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#B1B9AF] font-mono">Order #EL-1049</span>
                    <span className="text-[#8FFF00] tracking-wider uppercase font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#8FFF00] animate-ping"></span>
                      Kitchen Preparing
                    </span>
                  </div>

                  {/* Neo Lime Progress Bar */}
                  <div className="w-full h-2 bg-[#101710] rounded-full overflow-hidden p-0.5 border border-[#263323]">
                    <div className="h-full bg-gradient-to-r from-[#70D900] to-[#8FFF00] rounded-full w-[68%] transition-all duration-500 shadow-[0_0_10px_rgba(143, 255, 0,0.4)]"></div>
                  </div>

                  {/* Token Row */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-[#929B90]">Pickup Counter Token:</span>
                    <span className="badge-token">PIN 4291</span>
                  </div>
                </div>

                {/* Food Item Photographs & Realistic Details */}
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between p-2.5 bg-[#151F15]/70 rounded-xl border border-[#263323]">
                    <div className="flex items-center gap-3">
                      <img 
                        src="https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=80&w=150" 
                        alt="Butter Masala Dosa" 
                        className="w-12 h-12 rounded-lg object-cover border border-[#263323]"
                      />
                      <div>
                        <p className="font-bold text-xs text-[#F5F7F2] leading-tight">Butter Masala Dosa</p>
                        <p className="text-[11px] text-[#929B90] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-[#8FFF00]" /> Ready in ~8 mins
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-sm text-[#F5F7F2]">₹65.00</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-[#151F15]/70 rounded-xl border border-[#263323]">
                    <div className="flex items-center gap-3">
                      <img 
                        src="https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&q=80&w=150" 
                        alt="Tandoori Paneer Roll" 
                        className="w-12 h-12 rounded-lg object-cover border border-[#263323]"
                      />
                      <div>
                        <p className="font-bold text-xs text-[#F5F7F2] leading-tight">Tandoori Paneer Roll</p>
                        <p className="text-[11px] text-[#929B90] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-[#8FFF00]" /> Ready in ~8 mins
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-sm text-[#F5F7F2]">₹75.00</span>
                  </div>
                </div>

                {/* Bottom Card CTA */}
                <div className="mt-5">
                  <Link
                    to="/student/shops"
                    className="w-full btn-lime text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold shadow-[0_2px_12px_rgba(143, 255, 0,0.25)] hover:shadow-[0_4px_20px_rgba(143, 255, 0,0.4)]"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#050705]" /> Browse Menu
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INSTANT DEMO ACCESS BAR (DARK SURFACE WITH NEO LIME/SKY/AMBER BADGES) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 w-full">
        <div className="bg-[#101710] border border-[#263323] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#151F15] text-[#8FFF00] border border-[#1B261B] flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-[#F5F7F2] leading-tight">
                Instant Demo Access
              </h3>
              <p className="text-xs text-[#929B90] font-medium">
                Test EatLays right away without manual credentials
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={() => handleQuickLogin('STUDENT', 'student@demo.com', import.meta.env.VITE_DEMO_STUDENT_PASSWORD, 'Demo Student', '/student/shops')}
              disabled={switchingUser}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#151F15] text-[#8FFF00] border border-[#1B261B] hover:border-[#8FFF00] transition-all"
            >
              <GraduationCap className="w-3.5 h-3.5" /> Student Access
            </button>

            <button
              onClick={() => handleQuickLogin('VENDOR', 'vendor.nescafe@eatlays.local', import.meta.env.VITE_DEMO_VENDOR_PASSWORD, 'NesCafe Vendor', '/vendor/dashboard')}
              disabled={switchingUser}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#151F15] text-[#FFB547] border border-[#1B261B] hover:border-[#FFB547] transition-all"
            >
              <Store className="w-3.5 h-3.5" /> Vendor: NesCafe
            </button>

            <button
              onClick={() => handleQuickLogin('ADMIN', 'admin@demo.com', import.meta.env.VITE_DEMO_ADMIN_PASSWORD, 'Campus Admin', '/admin')}
              disabled={switchingUser}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#151F15] text-[#67A6C8] border border-[#1B261B] hover:border-[#67A6C8] transition-all"
            >
              <Shield className="w-3.5 h-3.5" /> Campus Admin
            </button>
          </div>
        </div>
      </section>

      {/* MINUTE MAN SPOTLIGHT HERO (HOSTEL DOORSTEP DELIVERY) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 w-full">
        <div className="bg-gradient-to-r from-[#101710] via-[#151F15] to-[#101710] border-2 border-[#8FFF00]/50 rounded-3xl p-6 sm:p-10 shadow-[0_0_35px_rgba(143,255,0,0.18)] flex flex-col lg:flex-row items-center justify-between gap-8 relative overflow-hidden">
          <div className="space-y-4 max-w-xl text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#151F15] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-black uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 fill-[#8FFF00]" /> Minute Man
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
              Need it? <span className="text-[#8FFF00]">Get it in a Minute.</span>
            </h2>
            <p className="text-sm font-semibold text-[#8FFF00]">Your hostel essentials, delivered.</p>
            <p className="text-sm text-[#B1B9AF] leading-relaxed">
              Hostel students can now order midnight snacks, instant noodles, chilled beverages, and everyday essentials delivered directly to their hostel room door by peer student delivery partners.
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <Link
                to="/minuteman"
                className="btn-lime px-6 py-3 rounded-xl font-black text-xs inline-flex items-center gap-2 shadow-lg hover:scale-105 transition-transform"
              >
                Order from Minute Man <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/minuteman/partner/apply"
                className="bg-[#151F15] hover:bg-[#1B271B] text-[#8FFF00] border border-[#263323] px-5 py-3 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition"
              >
                Become a Student Delivery Partner
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full max-w-sm shrink-0 text-left text-xs">
            <div className="bg-[#101710] p-4 rounded-2xl border border-[#263323]">
              <span className="text-[#8FFF00] font-black text-lg font-mono block">13</span>
              <span className="font-bold text-[#F5F7F2]">Boys Hostels</span>
              <p className="text-[10px] text-[#929B90]">BH-1 to BH-13 covered</p>
            </div>
            <div className="bg-[#101710] p-4 rounded-2xl border border-[#263323]">
              <span className="text-[#8FFF00] font-black text-lg font-mono block">12</span>
              <span className="font-bold text-[#F5F7F2]">Girls Hostels</span>
              <p className="text-[10px] text-[#929B90]">GH-1 to GH-12 covered</p>
            </div>
            <div className="bg-[#101710] p-4 rounded-2xl border border-[#263323]">
              <span className="text-[#8FFF00] font-black text-lg font-mono block">1</span>
              <span className="font-bold text-[#F5F7F2]">Uni-Apartment</span>
              <p className="text-[10px] text-[#929B90]">Full tower coverage</p>
            </div>
            <div className="bg-[#101710] p-4 rounded-2xl border border-[#263323]">
              <span className="text-[#8FFF00] font-black text-lg font-mono block">OTP</span>
              <span className="font-bold text-[#F5F7F2]">Secure Handover</span>
              <p className="text-[10px] text-[#929B90]">Verified at your door</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CAMPUS CANTEENS SECTION (4 CARDS PER ROW, DARK SURFACE #101710, LIME CTA) */}
      <section id="campus-outlets" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] uppercase tracking-wider mb-2">
                <Store className="w-4 h-4" /> Campus Dining Hub
              </div>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
                Explore Your Campus Favourites.
              </h2>
              <p className="text-[#B1B9AF] text-sm sm:text-base font-normal mt-1.5">
                Your favourite food outlets, just a tap away.
              </p>
            </div>

            <Link
              to="/student/shops"
              className="text-sm font-bold text-[#8FFF00] hover:text-[#A3FF12] flex items-center gap-1.5 group transition-colors"
            >
              View all canteens <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* 4 Outlets Grid (4 cols desktop, 2 cols tablet, 1 col mobile) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {outlets.map((outlet) => (
              <div
                key={outlet.id}
                className="bg-[#101710] border border-[#263323] rounded-2xl overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.35)] hover:border-[#8FFF00]/50 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Image Container with Dark Gradient Overlay & Open Badge */}
                  <div className="h-44 relative overflow-hidden bg-[#151F15]">
                    <img 
                      src={outlet.image} 
                      alt={outlet.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101710] via-transparent to-black/40"></div>
                    
                    <div className="absolute top-3 right-3">
                      <span className="badge-open">OPEN</span>
                    </div>

                    <div className="absolute bottom-3 left-3 flex items-center gap-2">
                      <span className="bg-[#050705]/80 backdrop-blur-md text-[11px] font-semibold text-[#F5F7F2] px-2.5 py-0.5 rounded-full border border-[#263323]">
                        ★ {outlet.rating || '4.8'}
                      </span>
                      <span className="bg-[#050705]/80 backdrop-blur-md text-[11px] font-semibold text-[#8FFF00] px-2.5 py-0.5 rounded-full border border-[#263323] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {outlet.prepTime}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-2">
                    <h3 className="font-display font-bold text-base text-[#F5F7F2] leading-snug line-clamp-1 group-hover:text-[#8FFF00] transition-colors">
                      {outlet.name}
                    </h3>

                    <p className="text-xs text-[#929B90] flex items-center gap-1 line-clamp-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#8FFF00] shrink-0" />
                      {outlet.location}
                    </p>

                    <p className="text-xs text-[#B1B9AF] line-clamp-2 leading-relaxed pt-1">
                      {outlet.description}
                    </p>
                  </div>
                </div>

                {/* Bottom Row */}
                <div className="p-5 pt-0 flex items-center justify-between border-t border-[#263323] mt-2">
                  <span className="text-xs font-semibold text-[#929B90]">
                    {outlet.itemCount} items available
                  </span>

                  <Link
                    to={`/student/shop/${outlet._id || outlet.id}`}
                    className="btn-lime text-xs font-bold px-4 py-2 rounded-xl shadow-[0_2px_8px_rgba(143, 255, 0,0.2)]"
                  >
                    View Menu →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FOOD DISCOVERY SECTION ("Cravings? We've Got You.") */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#101710]/50 border-y border-[#263323]">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8FFF00] uppercase tracking-wider mb-2">
                <Flame className="w-4 h-4" /> Fast Campus Cravings
              </div>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
                Cravings? We've Got You.
              </h2>
              <p className="text-[#B1B9AF] text-sm sm:text-base font-normal mt-1.5">
                Freshly prepared bites and hot student meals ready for counter collection.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
              {FOOD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                    selectedCategory === cat 
                      ? 'bg-[#8FFF00] text-[#050705] shadow-[0_0_12px_rgba(143, 255, 0,0.35)]' 
                      : 'bg-[#101710] text-[#B1B9AF] hover:text-[#F5F7F2] border border-[#263323]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Food Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredFood.map((food) => (
              <div
                key={food.id}
                className="bg-[#101710] border border-[#263323] rounded-2xl overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.35)] hover:border-[#8FFF00]/50 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Food Image with Dark Gradient & Veg Indicator */}
                  <div className="h-44 relative overflow-hidden bg-[#151F15]">
                    <img 
                      src={food.image} 
                      alt={food.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101710] via-transparent to-black/40"></div>
                    
                    {/* Veg indicator badge */}
                    <div className="absolute top-3 left-3 bg-[#050705]/80 backdrop-blur-md px-2 py-1 rounded-md border border-[#263323] flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 border border-[#8FFF00] flex items-center justify-center p-0.5">
                        <div className="w-1.5 h-1.5 bg-[#8FFF00] rounded-full"></div>
                      </div>
                      <span className="text-[10px] font-bold text-[#F5F7F2]">VEG</span>
                    </div>

                    <div className="absolute bottom-3 left-3">
                      <span className="text-[11px] font-semibold text-[#8FFF00] bg-[#050705]/85 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-[#263323] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {food.prepTime}
                      </span>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8FFF00]">
                      {food.category}
                    </p>
                    <h3 className="font-display font-bold text-base text-[#F5F7F2] leading-snug line-clamp-1 group-hover:text-[#8FFF00] transition-colors">
                      {food.name}
                    </h3>
                    <p className="text-xs text-[#929B90] flex items-center gap-1 font-medium">
                      <Store className="w-3 h-3 text-[#8FFF00]" /> {food.outlet}
                    </p>
                  </div>
                </div>

                {/* Price and Add to Cart Action */}
                <div className="p-4 pt-2 border-t border-[#263323] flex items-center justify-between">
                  <span className="font-display font-black text-lg text-[#F5F7F2]">
                    ₹{food.price}.00
                  </span>

                  <button
                    onClick={() => handleAddShowcaseItem(food)}
                    className="btn-lime px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_2px_8px_rgba(143, 255, 0,0.2)]"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add to Tray
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. HOW EATLAYS WORKS (3 DARK CARDS WITH LARGE LIME STEP NUMBERS) */}
      <section id="how-it-works" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block px-4 py-1 rounded-full bg-[#101710] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-bold tracking-wider uppercase mb-3">
              Campus Pre-Order Flow
            </span>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
              Your Break. Three Simple Steps.
            </h2>
            <p className="text-[#B1B9AF] text-sm sm:text-base font-normal mt-2">
              Order before the lecture ends. Zero time wasted standing in long counter lines.
            </p>
          </div>

          {/* 3 Step Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-7 flex flex-col justify-between hover:border-[#8FFF00]/40 transition-all duration-300 group shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
              <div>
                <span className="font-display font-black text-5xl text-[#8FFF00] block mb-4 group-hover:scale-105 transition-transform">
                  01
                </span>
                <h3 className="font-display font-bold text-xl text-[#F5F7F2] mb-2.5">
                  Choose Your Canteen
                </h3>
                <p className="text-sm text-[#B1B9AF] leading-relaxed">
                  Browse menus across academic blocks, hostel concourses, and food courts. Filter by preparation time to match your break schedule.
                </p>
              </div>
              <div className="pt-6 mt-6 border-t border-[#263323] flex items-center gap-1.5 text-xs text-[#8FFF00] font-bold">
                <MapPin className="w-3.5 h-3.5" /> Filtered by Campus Block & Counter
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-7 flex flex-col justify-between hover:border-[#8FFF00]/40 transition-all duration-300 group shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
              <div>
                <span className="font-display font-black text-5xl text-[#8FFF00] block mb-4 group-hover:scale-105 transition-transform">
                  02
                </span>
                <h3 className="font-display font-bold text-xl text-[#F5F7F2] mb-2.5">
                  Order Before the Rush
                </h3>
                <p className="text-sm text-[#B1B9AF] leading-relaxed">
                  Select your items and pay securely with Student UPI or Campus ID. The kitchen immediately schedules preparation for your selected break slot.
                </p>
              </div>
              <div className="pt-6 mt-6 border-t border-[#263323] flex items-center gap-1.5 text-xs text-[#8FFF00] font-bold">
                <ChefHat className="w-3.5 h-3.5" /> Direct Kitchen Ticket Transmission
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-[#101710] border border-[#263323] rounded-2xl p-7 flex flex-col justify-between hover:border-[#8FFF00]/40 transition-all duration-300 group shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
              <div>
                <span className="font-display font-black text-5xl text-[#8FFF00] block mb-4 group-hover:scale-105 transition-transform">
                  03
                </span>
                <h3 className="font-display font-bold text-xl text-[#F5F7F2] mb-2.5">
                  Pick Up and Enjoy
                </h3>
                <p className="text-sm text-[#B1B9AF] leading-relaxed">
                  Bypass the general queue straight to the designated EatLays Fast Counter. Flash your digital PIN token and collect your hot meal instantly.
                </p>
              </div>
              <div className="pt-6 mt-6 border-t border-[#263323] flex items-center gap-1.5 text-xs text-[#8FFF00] font-bold">
                <Clock className="w-3.5 h-3.5" /> 0 Minutes Wasted in Line
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. LIVE ORDER TRACKING SECTION (5-STAGE STATUS PIPELINE WITH LIME ACTIVE) */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#101710]/40 border-y border-[#263323]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left Info */}
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#101710] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-bold uppercase tracking-wider">
                Precision Queue Technology
              </span>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
                Real-Time Preparation Tracking.
              </h2>
              <p className="text-sm sm:text-base text-[#B1B9AF] leading-relaxed">
                Know the exact minute your sandwich, dosa or coffee is entering the kitchen grill and when it is packed at the pickup station. No guessing, no crowded counters.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#8FFF00]/20 flex items-center justify-center text-[#8FFF00] mt-0.5 shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <p className="text-xs text-[#B1B9AF]">
                    <strong className="text-[#F5F7F2]">Dedicated Fast Track Counter:</strong> Separate express collection bay exclusively for EatLays digital orders.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#8FFF00]/20 flex items-center justify-center text-[#8FFF00] mt-0.5 shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <p className="text-xs text-[#B1B9AF]">
                    <strong className="text-[#F5F7F2]">Secure 4-Digit PIN Token:</strong> Guarantees your hot food is handed only to you.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/student/shops"
                  className="btn-lime text-sm px-6 py-3 rounded-xl font-bold inline-flex items-center gap-2"
                >
                  Experience Live Tracking <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right Interactive Tracking Card */}
            <div className="lg:col-span-7">
              <div className="bg-[#101710] border border-[#263323] rounded-3xl p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
                
                {/* Header with PIN */}
                <div className="flex flex-wrap items-center justify-between pb-6 border-b border-[#263323] gap-4">
                  <div>
                    <span className="text-xs font-mono text-[#929B90]">CAMPUS PRE-ORDER</span>
                    <h3 className="font-display font-black text-xl text-[#F5F7F2] mt-0.5">Order #EL-1049</h3>
                    <p className="text-xs text-[#8FFF00] font-semibold flex items-center gap-1 mt-0.5">
                      <Store className="w-3.5 h-3.5" /> Central Food Court — NesCafe Station
                    </p>
                  </div>

                  <div className="flex flex-col items-end">
                    <span className="text-[11px] text-[#929B90] uppercase font-bold tracking-wider">Pickup PIN</span>
                    <span className="badge-token text-base py-1 px-4 mt-0.5">PIN 4291</span>
                  </div>
                </div>

                {/* 5-Step Pipeline */}
                <div className="py-8">
                  <div className="relative">
                    {/* Connecting line */}
                    <div className="absolute top-4 left-4 right-4 h-1 bg-[#151F15] -z-0">
                      <div className="h-full bg-[#8FFF00] w-[60%] transition-all"></div>
                    </div>

                    <div className="grid grid-cols-5 relative z-10 text-center gap-1">
                      {/* Step 1: Placed */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#8FFF00] text-[#050705] flex items-center justify-center font-bold text-xs shadow-[0_0_12px_rgba(143, 255, 0,0.5)]">
                          ✓
                        </div>
                        <span className="text-[11px] font-bold text-[#F5F7F2] mt-2">Placed</span>
                        <span className="text-[9px] text-[#929B90]">1:10 PM</span>
                      </div>

                      {/* Step 2: Accepted */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#8FFF00] text-[#050705] flex items-center justify-center font-bold text-xs shadow-[0_0_12px_rgba(143, 255, 0,0.5)]">
                          ✓
                        </div>
                        <span className="text-[11px] font-bold text-[#F5F7F2] mt-2">Accepted</span>
                        <span className="text-[9px] text-[#929B90]">1:11 PM</span>
                      </div>

                      {/* Step 3: Preparing */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#8FFF00] text-[#050705] flex items-center justify-center font-bold text-xs shadow-[0_0_12px_rgba(143, 255, 0,0.5)] animate-pulse">
                          🍳
                        </div>
                        <span className="text-[11px] font-black text-[#8FFF00] mt-2">Preparing</span>
                        <span className="text-[9px] text-[#8FFF00]">In Kitchen</span>
                      </div>

                      {/* Step 4: Ready */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#151F15] text-[#929B90] border border-[#1B261B] flex items-center justify-center font-bold text-xs">
                          4
                        </div>
                        <span className="text-[11px] font-medium text-[#929B90] mt-2">Ready</span>
                        <span className="text-[9px] text-[#929B90]">ETA 4m</span>
                      </div>

                      {/* Step 5: Completed */}
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-[#151F15] text-[#929B90] border border-[#1B261B] flex items-center justify-center font-bold text-xs">
                          5
                        </div>
                        <span className="text-[11px] font-medium text-[#929B90] mt-2">Collected</span>
                        <span className="text-[9px] text-[#929B90]">Final</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress Alert Banner */}
                <div className="bg-[#151F15] border border-[#1B261B] rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#8FFF00] animate-ping"></div>
                    <p className="text-xs font-semibold text-[#F5F7F2]">
                      Chef is currently grilling your <span className="text-[#8FFF00]">Butter Masala Dosa</span>.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#8FFF00] bg-[#101710] px-3 py-1 rounded-lg border border-[#263323]">
                    ~4 Mins Left
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. PARTNER WITH EATLAYS SECTION */}
      <section className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-[#101710] border border-[#263323] rounded-3xl p-8 sm:p-12 lg:p-16 relative overflow-hidden shadow-[0_16px_50px_rgba(0,0,0,0.6)]">
            
            {/* Ambient Lime Glow behind content */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-[#8FFF00]/10 rounded-full blur-[100px] pointer-events-none"></div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
              {/* Left Info */}
              <div className="lg:col-span-6 space-y-6">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[#151F15] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-bold uppercase tracking-wider">
                  For Campus Canteen Operators
                </span>
                
                <h2 className="font-display font-black text-3xl sm:text-4xl text-[#F5F7F2] tracking-tight">
                  Your Canteen. Smarter Operations.
                </h2>
                
                <p className="text-sm sm:text-base text-[#B1B9AF] leading-relaxed">
                  Eliminate counter chaos during peak lecture breaks. Modernize your kitchen with real-time digital ticket queues, dynamic inventory control, and live sales analytics.
                </p>

                {/* Features List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                  <div className="flex items-center gap-2.5 text-xs text-[#F5F7F2] font-semibold bg-[#151F15] p-3 rounded-xl border border-[#263323]">
                    <Layers className="w-4 h-4 text-[#8FFF00]" /> Digital Order Management
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#F5F7F2] font-semibold bg-[#151F15] p-3 rounded-xl border border-[#263323]">
                    <UtensilsCrossed className="w-4 h-4 text-[#8FFF00]" /> Dynamic Menu Control
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#F5F7F2] font-semibold bg-[#151F15] p-3 rounded-xl border border-[#263323]">
                    <BarChart3 className="w-4 h-4 text-[#8FFF00]" /> Smart Inventory Tracking
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#F5F7F2] font-semibold bg-[#151F15] p-3 rounded-xl border border-[#263323]">
                    <TrendingUp className="w-4 h-4 text-[#8FFF00]" /> Real-Time Sales Analytics
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <Link
                    to="/vendor/dashboard"
                    className="btn-lime px-6 py-3.5 text-sm font-black rounded-xl inline-flex items-center gap-2 shadow-[0_2px_12px_rgba(143, 255, 0,0.25)]"
                  >
                    Become an EatLays Partner <ArrowRight className="w-4 h-4 text-[#050705]" />
                  </Link>

                  <Link
                    to="/admin"
                    className="btn-secondary px-5 py-3.5 text-sm font-bold rounded-xl"
                  >
                    Campus Admin Console
                  </Link>
                </div>
              </div>

              {/* Right Visual Dashboard Preview */}
              <div className="lg:col-span-6">
                <div className="bg-[#151F15] border border-[#1B261B] rounded-2xl p-5 shadow-2xl space-y-4">
                  {/* Dashboard header mock */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#263323]">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-[#FF5555]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#FFB547]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#8FFF00]"></div>
                      <span className="text-xs font-mono text-[#929B90] ml-2">Kitchen Console Live</span>
                    </div>
                    <span className="text-xs font-bold text-[#8FFF00] bg-[#101710] px-2.5 py-0.5 rounded-full border border-[#263323]">
                      Peak Break Hours
                    </span>
                  </div>

                  {/* 3 Metrics */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-[#101710] p-3 rounded-xl border border-[#263323]">
                      <span className="text-[10px] text-[#929B90] uppercase font-bold">Active Queue</span>
                      <p className="font-display font-black text-xl text-[#F5F7F2] mt-0.5">14 Orders</p>
                    </div>
                    <div className="bg-[#101710] p-3 rounded-xl border border-[#263323]">
                      <span className="text-[10px] text-[#929B90] uppercase font-bold">Today Revenue</span>
                      <p className="font-display font-black text-xl text-[#8FFF00] mt-0.5">₹14,820</p>
                    </div>
                    <div className="bg-[#101710] p-3 rounded-xl border border-[#263323]">
                      <span className="text-[10px] text-[#929B90] uppercase font-bold">Avg Prep Time</span>
                      <p className="font-display font-black text-xl text-[#F5F7F2] mt-0.5">7.4 min</p>
                    </div>
                  </div>

                  {/* Sample Live Order Items in Kitchen */}
                  <div className="space-y-2 pt-1">
                    <div className="p-2.5 bg-[#101710] rounded-xl border border-[#263323] flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-[#F5F7F2]">#EL-1052 • PIN 8301</p>
                        <p className="text-[11px] text-[#929B90]">2x Masala Maggi, 1x Cold Coffee</p>
                      </div>
                      <span className="bg-[#8FFF00]/20 text-[#8FFF00] font-bold px-2 py-0.5 rounded text-[10px]">
                        PREPARING
                      </span>
                    </div>

                    <div className="p-2.5 bg-[#101710] rounded-xl border border-[#263323] flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-[#F5F7F2]">#EL-1051 • PIN 4291</p>
                        <p className="text-[11px] text-[#929B90]">1x Paneer Tikka Sandwich</p>
                      </div>
                      <span className="bg-[#FFB547]/20 text-[#FFB547] font-bold px-2 py-0.5 rounded text-[10px]">
                        ACCEPTED
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA SECTION ("Ready to Reclaim Your Break?") */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8" id="about-us">
        <div className="max-w-7xl mx-auto">
          <div className="bg-gradient-to-b from-[#101710] to-[#050705] border border-[#263323] rounded-[28px] p-8 sm:p-12 md:p-16 text-center text-white relative overflow-hidden shadow-[0_0_50px_rgba(143, 255, 0,0.12)]">
            
            {/* Subtle Lime Ambient Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-[#8FFF00]/10 rounded-full blur-[100px] pointer-events-none"></div>

            <div className="relative z-10 max-w-2xl mx-auto space-y-5">
              <span className="inline-block px-4 py-1 rounded-full bg-[#151F15] border border-[#8FFF00]/40 text-[#8FFF00] text-xs font-bold uppercase tracking-wider">
                Start Eating Smart
              </span>

              <h2 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tight leading-tight text-[#F5F7F2]">
                Ready to Reclaim Your Break?
              </h2>

              <p className="text-sm sm:text-base text-[#B1B9AF] leading-relaxed font-normal">
                Join thousands of students and faculty pre-ordering hot food ahead of peak lecture bells. Zero counter queues, zero service fees.
              </p>

              <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/student/shops"
                  className="btn-lime px-8 py-3.5 text-sm sm:text-base font-black rounded-xl shadow-[0_4px_16px_rgba(143, 255, 0,0.3)] hover:shadow-[0_6px_28px_rgba(143, 255, 0,0.5)]"
                >
                  Start Ordering
                </Link>

                <Link
                  to="/register"
                  className="btn-secondary px-7 py-3.5 text-sm sm:text-base font-semibold rounded-xl"
                >
                  Create Your Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;
