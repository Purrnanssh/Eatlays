import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Clock, ShoppingBag, UtensilsCrossed, ArrowRight, MapPin, CheckCircle2, ChevronRight, PlayCircle, Star, Users, GraduationCap, Building } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Home = () => {
  const { user } = useAuth();
  const [outlets, setOutlets] = useState([]);
  
  useEffect(() => {
    // Fetch real outlet data for the Explore section
    const fetchOutlets = async () => {
      try {
        const { data } = await axios.get('/api/shops');
        // Get unique outlets to avoid repeating identical names across food courts in the demo display
        const unique = [];
        const seen = new Set();
        data.forEach(shop => {
          if (!seen.has(shop.name)) {
            seen.add(shop.name);
            unique.push(shop);
          }
        });
        setOutlets(unique.slice(0, 6)); // Display top 6
      } catch (err) {
        console.error(err);
      }
    };
    fetchOutlets();
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. HERO SECTION */}
      <section className="relative h-screen flex items-center justify-center -mt-16 overflow-hidden">
        {/* Video Background Architecture */}
        <div className="absolute inset-0 z-0 bg-black">
          {/* Note: The video source is a placeholder for local architecture. 
              In production, place the real MP4 in /public/videos/eazyeats-hero.mp4 */}
          <video 
            autoPlay 
            muted 
            loop 
            playsInline 
            className="w-full h-full object-cover opacity-60"
            poster="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=1920"
          >
            <source src="/videos/eazyeats-hero.mp4" type="video/mp4" />
          </video>
          {/* Fallback dark overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-gray-900/30"></div>
        </div>

        <div className="relative z-10 w-full max-w-5xl mx-auto px-4 text-center mt-16">
          <motion.div 
            initial={{ opacity: 0, y: 30 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl sm:text-6xl md:text-8xl font-black text-white tracking-tight leading-[1.1] mb-6">
              SKIP THE QUEUE.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-200">
                ENJOY YOUR BREAK.
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 font-medium mb-10 max-w-2xl mx-auto leading-relaxed">
              Order ahead from your campus food courts, pick it up exactly when it's ready.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              {user ? (
                <Link to={user.role === 'VENDOR' ? "/vendor/dashboard" : "/student/shops"} className="bg-primary hover:bg-primary-dark text-white font-bold px-8 py-4 rounded-full text-lg transition-all shadow-xl hover:shadow-blue-500/30 hover:-translate-y-1 w-full sm:w-auto flex items-center justify-center gap-2">
                  Go to Dashboard <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <Link to="/login" className="bg-primary hover:bg-primary-dark text-white font-bold px-8 py-4 rounded-full text-lg transition-all shadow-xl hover:shadow-blue-500/30 hover:-translate-y-1 w-full sm:w-auto flex items-center justify-center gap-2">
                  Start Ordering <ArrowRight className="w-5 h-5" />
                </Link>
              )}
              <a href="#explore" className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/20 font-bold px-8 py-4 rounded-full text-lg transition-all w-full sm:w-auto">
                Explore Food Courts
              </a>
            </div>
            
            <div className="mt-16 flex flex-wrap justify-center gap-6 text-sm text-gray-400 font-medium">
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-400" /> Trusted Campus Food Experience</span>
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-400" /> 15+ Outlets</span>
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-400" /> Live Order Tracking</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. WHY EAZYEATS? */}
      <section className="py-24 bg-white px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black text-gray-900 mb-4">Why EazyEats?</h2>
            <p className="text-xl text-gray-500 max-w-2xl mx-auto">We're reimagining the campus dining experience.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { title: "Skip Long Queues", desc: "Order while you're in class. Never stand in line again.", icon: Clock, color: "text-blue-600", bg: "bg-blue-50" },
              { title: "Save Your Break", desc: "Pick up exactly when your food is hot and ready.", icon: UtensilsCrossed, color: "text-orange-600", bg: "bg-orange-50" },
              { title: "Know Your Status", desc: "Track your order in real time from your phone.", icon: Activity, color: "text-green-600", bg: "bg-green-50" },
              { title: "Easy Pickup", desc: "Show your order number and collect immediately.", icon: ShoppingBag, color: "text-purple-600", bg: "bg-purple-50" }
            ].map((feature, i) => (
              <div key={i} className="p-8 rounded-3xl bg-gray-50 hover:bg-white hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                <div className={`w-14 h-14 rounded-2xl ${feature.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                  <feature.icon className={`w-7 h-7 ${feature.color}`} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-500 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. HOW EAZYEATS WORKS */}
      <section id="how-it-works" className="py-24 bg-gray-900 px-4 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-4xl font-black mb-4">How EazyEats Works</h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">Four simple steps to food freedom.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: "01", title: "Choose Food Court", desc: "Select your preferred campus dining location." },
              { step: "02", title: "Pick Your Favorite Outlet", desc: "Browse menus from over 15+ different restaurants." },
              { step: "03", title: "Order & Pay", desc: "Customize your meal and use our seamless checkout." },
              { step: "04", title: "Pick Up When Ready", desc: "We'll notify you the exact moment your food is ready." }
            ].map((item, i) => (
              <div key={i} className="relative">
                {i < 3 && <div className="hidden md:block absolute top-12 left-1/2 w-full h-0.5 bg-gray-800"></div>}
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="w-24 h-24 rounded-full bg-gray-800 border-4 border-gray-900 flex items-center justify-center mb-6 text-2xl font-black text-blue-400 shadow-2xl">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                  <p className="text-gray-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. EXPLORE CAMPUS FOOD */}
      <section id="explore" className="py-24 bg-gray-50 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
            <div>
              <h2 className="text-4xl font-black text-gray-900 mb-4">Explore Campus Food</h2>
              <p className="text-xl text-gray-500">Discover what's cooking across campus right now.</p>
            </div>
            <Link to="/student/shops" className="text-primary font-bold flex items-center gap-2 hover:text-primary-dark group">
              View all outlets <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {outlets.map((shop) => (
              <Link to={user ? "/student/shops" : "/login"} key={shop._id} className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group border border-gray-100">
                <div className="h-48 overflow-hidden relative">
                  <img src={shop.image} alt={shop.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-black shadow-sm flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" /> 4.8
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{shop.name}</h3>
                  <div className="flex items-center text-gray-500 text-sm font-medium gap-2 mb-4">
                    <MapPin className="w-4 h-4" /> {shop.foodCourtId?.name || "Campus Food Court"}
                  </div>
                  <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                    <span className="text-sm font-bold text-gray-400">~15 min prep</span>
                    <span className="text-primary font-bold group-hover:translate-x-1 transition-transform flex items-center">Menu <ChevronRight className="w-4 h-4" /></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. LIVE ORDER TRACKING (MOCKUP) */}
      <section className="py-24 bg-white px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 relative">
            <div className="absolute inset-0 bg-blue-50 rounded-full blur-3xl transform scale-150 -z-10"></div>
            <div className="bg-white border border-gray-100 p-8 md:p-12 rounded-3xl shadow-2xl max-w-md mx-auto">
              <div className="flex justify-between items-center mb-8 pb-6 border-b border-gray-100">
                <div>
                  <h4 className="font-black text-gray-900 text-xl">Order #NQ1024</h4>
                  <p className="text-gray-500">Protein House</p>
                </div>
                <span className="bg-orange-100 text-orange-700 font-bold px-3 py-1 rounded-full text-sm">PREPARING</span>
              </div>

              <div className="space-y-8 relative before:absolute before:inset-0 before:ml-[15px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-200 before:to-transparent">
                {[
                  { status: 'Order Placed', time: '10:32 AM', active: true },
                  { status: 'Accepted', time: '10:33 AM', active: true },
                  { status: 'Preparing', time: '10:35 AM', active: true, pulse: true },
                  { status: 'Ready for Pickup', time: 'Waiting...', active: false },
                  { status: 'Completed', time: '', active: false }
                ].map((step, i) => (
                  <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full border-4 border-white bg-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 relative z-10">
                      <div className={`w-3 h-3 rounded-full ${step.active ? 'bg-primary' : 'bg-gray-300'} ${step.pulse ? 'animate-ping opacity-75' : ''}`}></div>
                      {step.pulse && <div className="absolute w-3 h-3 rounded-full bg-primary"></div>}
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex justify-between items-center">
                      <span className={`font-bold ${step.active ? 'text-gray-900' : 'text-gray-400'}`}>{step.status}</span>
                      <span className="text-xs text-gray-400 font-medium">{step.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="order-1 lg:order-2">
            <h2 className="text-4xl font-black text-gray-900 mb-6">Live Order Tracking</h2>
            <p className="text-xl text-gray-500 mb-8 leading-relaxed">
              No more guessing. Watch your order progress in real-time from the moment it's accepted until the second it's ready for collection.
            </p>
            <ul className="space-y-6">
              <li className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                  <PlayCircle className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-900 mb-1">Instant Notifications</h4>
                  <p className="text-gray-500">See immediately when a vendor starts preparing your food.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-orange-500" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-900 mb-1">Zero Wait Time</h4>
                  <p className="text-gray-500">Walk up to the counter exactly when your order status turns to READY.</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 6. FOR EVERYONE ON CAMPUS */}
      <section className="py-24 bg-gray-50 px-4 border-t border-gray-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black text-gray-900 mb-4">One campus. One place to order.</h2>
            <p className="text-xl text-gray-500 max-w-2xl mx-auto">Built for everyone who calls this campus home.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: "Students", icon: GraduationCap, color: "text-blue-600", bg: "bg-blue-100" },
              { title: "Faculty", icon: Building, color: "text-purple-600", bg: "bg-purple-100" },
              { title: "Visitors", icon: Users, color: "text-green-600", bg: "bg-green-100" }
            ].map((role, i) => (
              <div key={i} className="bg-white p-8 rounded-3xl text-center border border-gray-100 shadow-sm hover:shadow-xl transition-shadow">
                <div className={`w-20 h-20 mx-auto rounded-full ${role.bg} flex items-center justify-center mb-6`}>
                  <role.icon className={`w-10 h-10 ${role.color}`} />
                </div>
                <h3 className="text-2xl font-black text-gray-900">{role.title}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="py-24 bg-primary px-4 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="max-w-3xl mx-auto relative z-10">
          <h2 className="text-4xl md:text-5xl font-black text-white mb-6">Your break is too short to spend in a queue.</h2>
          <p className="text-blue-100 text-xl md:text-2xl mb-12 font-medium">Join the thousands already eating smarter.</p>
          <Link to="/register" className="bg-white text-primary hover:bg-gray-50 hover:scale-105 font-black px-12 py-5 rounded-full text-xl transition-all shadow-2xl inline-block">
            Start Ordering Now
          </Link>
        </div>
      </section>
    </div>
  );
};

// Activity Icon Component (since it's not exported by default from lucide in this environment)
const Activity = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
  </svg>
);

export default Home;
