import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../hooks/useCart';
import {
  Plus,
  Minus,
  Search,
  ChevronRight,
  ShoppingBag,
  ArrowLeft,
  Info,
  Star,
  X,
  Clock,
  UtensilsCrossed,
  MapPin,
  ArrowRight,
  BookOpen,
  ChevronDown,
} from 'lucide-react';
import { getOrderPreference, setOrderPreference } from '../../utils/orderPreference';
import { AUTHENTIC_MENUS } from '../../data/authenticMenus';
import FoodCard from '../../components/common/FoodCard';
import { VegMark } from '../../components/common/CardBits';
import { FALLBACK_FOOD_IMAGE, getKitchenVisual, getOutletHighlights } from '../../utils/foodVisuals';

const ORDER_TYPES = [
  { value: 'DINE_IN', label: 'Dine in', Icon: UtensilsCrossed },
  { value: 'TAKEAWAY', label: 'Takeaway', Icon: ShoppingBag },
];

// Navbar (76px) + sticky menu bar — sections land just below both.
const SPY_OFFSET = 150;
// A section becomes active once its heading reaches this far down the viewport,
// so the rail reacts as soon as a new category comes into view (not after it hits the top).
const SPY_TRIGGER_RATIO = 0.35;

const HEX_24_REGEX = /^[a-fA-F0-9]{24}$/;
const isShowcaseItem = (item) =>
  !item || item.isShowcaseOnly === true || item.isOrderable === false || !HEX_24_REGEX.test(String(item._id || ''));

const markShowcaseItems = (items = []) =>
  items.map((item) => ({ ...item, isShowcaseOnly: true, isOrderable: false }));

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
  const { addToCart, updateQuantity, removeFromCart, cart, cartTotal } = useCart();
  const [shop, setShop] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState(null);
  const sectionRefs = useRef({});
  const menuWrapRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  // While a chip-initiated smooth scroll runs, scroll-spy is paused so the
  // highlight doesn't flicker through every category in between.
  const spyLockRef = useRef(false);
  const spyUnlockTimer = useRef(0);
  const [orderType, setOrderTypeState] = useState(() => getOrderPreference() || 'DINE_IN');

  const setOrderType = (value) => {
    setOrderTypeState(value);
    setOrderPreference(value); // checkout preselects this
  };

  useEffect(() => {
    const fetchShopAndMenu = async () => {
      try {
        const [shopRes, menuRes] = await Promise.all([
          axios.get(`/api/shops/${shopId}`).catch(() => null),
          axios.get(`/api/shops/${shopId}/menu`).catch(() => null),
        ]);

        let currentShop = shopRes?.data;
        let menuItems = menuRes?.data;

        if (!currentShop) {
          const { outletName } = resolveAuthenticMenu(shopId);
          currentShop = {
            _id: shopId,
            name: outletName,
            location: shopId.includes('apt') ? 'Apartment Food Courts' : 'Campus Café',
            description: `Authentic ${outletName} canteen counter showcase.`,
            image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=85&w=1200',
            estimatedPreparationTime: 10,
            rating: '4.8',
            isOpen: true,
            isShowcaseOnly: true,
            isOrderable: false,
            foodCourtId: { name: shopId.includes('apt') ? 'Apartment Food Courts' : 'Campus Café' },
          };
        }

        const isGenericDemo =
          Array.isArray(menuItems) &&
          menuItems.some((i) => i.name === 'Signature Veg Cheese Sandwich' && i._id === 'item-1');

        if (!menuItems || !Array.isArray(menuItems) || menuItems.length === 0 || isGenericDemo) {
          const { items } = resolveAuthenticMenu(shopId, currentShop.name);
          menuItems = markShowcaseItems(items);
        }

        setShop(currentShop);
        setMenu(menuItems);
      } catch {
        const { outletName, items } = resolveAuthenticMenu(shopId);
        const showcaseItems = markShowcaseItems(items);
        setShop({
          _id: shopId,
          name: outletName,
          location: 'Campus Dining Counter',
          description: `Authentic ${outletName} showcase menu.`,
          image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=85&w=1200',
          estimatedPreparationTime: 10,
          rating: '4.8',
          isOpen: true,
          isShowcaseOnly: true,
          isOrderable: false,
          foodCourtId: { name: 'Campus Food Court' },
        });
        setMenu(showcaseItems);
      } finally {
        setLoading(false);
      }
    };
    fetchShopAndMenu();
  }, [shopId]);

  const getItemCartQty = (menuItemId) => {
    const found = cart.items.find((i) => i.menuItemId === menuItemId);
    return found ? found.quantity : 0;
  };

  const handleAddDish = (item) => {
    if (shop?.isShowcaseOnly === true || isShowcaseItem(item)) return;
    if (!item.isAvailable || !shop?.isOpen) return;
    addToCart(item, shopId);
  };

  const handleIncrementDish = (item) => {
    const current = getItemCartQty(item._id);
    if (current === 0) {
      handleAddDish(item);
    } else {
      updateQuantity(item._id, 1);
    }
  };

  const handleDecrementDish = (item) => {
    const current = getItemCartQty(item._id);
    if (current <= 1) {
      removeFromCart(item._id);
    } else {
      updateQuantity(item._id, -1);
    }
  };

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q);
      return matchesSearch;
    });
  }, [menu, searchQuery]);

  // Dishes grouped under their category, in menu order.
  const sections = useMemo(
    () =>
      Object.entries(
        filteredMenu.reduce((acc, item) => {
          const key = item.category || 'More';
          (acc[key] ||= []).push(item);
          return acc;
        }, {})
      ),
    [filteredMenu]
  );
  const sectionKey = sections.map(([t]) => t).join('|');

  // Scroll-spy: the last category whose heading has entered the upper part of the viewport is active.
  useEffect(() => {
    if (!sectionKey) return undefined;
    const titles = sectionKey.split('|');
    const compute = () => {
      const trigger = Math.max(SPY_OFFSET + 12, window.innerHeight * SPY_TRIGGER_RATIO);
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) return titles[titles.length - 1];
      let current = titles[0];
      for (const title of titles) {
        const el = sectionRefs.current[title];
        if (el && el.getBoundingClientRect().top <= trigger) current = title;
      }
      return current;
    };
    const apply = () => {
      const next = compute();
      setActiveSection((prev) => (prev === next ? prev : next));
    };
    const update = () => {
      if (spyLockRef.current) {
        // Release the lock once the programmatic scroll settles, then resync.
        clearTimeout(spyUnlockTimer.current);
        spyUnlockTimer.current = setTimeout(() => {
          spyLockRef.current = false;
          apply();
        }, 120);
        return;
      }
      // Scroll events are already frame-aligned; update in the same frame.
      apply();
    };
    setActiveSection(compute());
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      clearTimeout(spyUnlockTimer.current);
    };
  }, [sectionKey]);

  // Close the section menu on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointer = (e) => {
      if (!menuWrapRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const jumpTo = useCallback((title) => {
    const el = sectionRefs.current[title];
    if (!el) return;
    // Highlight immediately — don't wait for the scroll to arrive.
    setActiveSection(title);
    spyLockRef.current = true;
    clearTimeout(spyUnlockTimer.current);
    spyUnlockTimer.current = setTimeout(() => {
      spyLockRef.current = false;
    }, 1200);
    const top = el.getBoundingClientRect().top + window.scrollY - SPY_OFFSET + 4;
    window.scrollTo({ top, behavior: 'smooth' });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBFAF8]">
        <div className="container-wide pt-6 animate-pulse">
          <div className="h-4 w-24 rounded-full bg-[#EFECE8]" />
          <div className="mt-5 h-[260px] md:h-[320px] rounded-[28px] bg-[#EFECE8]" />
          <div className="mt-8 flex gap-2">
            {[72, 96, 110, 84].map((w) => (
              <div key={w} className="h-10 rounded-full bg-[#EFECE8]" style={{ width: w }} />
            ))}
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[900px]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[134px] rounded-[22px] bg-[#EFECE8]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
        <p className="font-display font-bold text-[22px] tracking-[-0.02em]">Kitchen not found</p>
        <Link to="/student/shops" className="mt-4 btn-secondary text-[14px]">
          <ArrowLeft className="w-4 h-4" /> All kitchens
        </Link>
      </div>
    );
  }

  const isShowcaseMenu =
    Boolean(shop?.isShowcaseOnly) ||
    (menu.length > 0 && menu.every(isShowcaseItem)) ||
    menu.some((item) => item?.isShowcaseOnly === true);

  const highlights = getOutletHighlights(shop.name, shop.description);
  const displayRating = shop.rating || highlights.rating || '4.8';
  const cartItemCount = cart.items.reduce((s, i) => s + i.quantity, 0);
  const prepTime = shop.estimatedPreparationTime || 10;
  const visual = getKitchenVisual(shop, 1600);
  const orderTypeLabel = orderType === 'DINE_IN' ? 'Dine in' : 'Takeaway';
  const placeName = shop.foodCourtId?.name || shop.location || 'Campus Café';
  const menuCountByCategory = menu.reduce((acc, item) => {
    const key = item.category || 'More';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const allCategories = Object.keys(menuCountByCategory);
  const visibleCategories = new Set(sections.map(([t]) => t));

  const renderCard = (item, idx) => {
    const itemShowcaseOnly = Boolean(shop?.isShowcaseOnly) || isShowcaseItem(item);
    const addDisabled = itemShowcaseOnly || !item.isAvailable || !shop.isOpen;
    const disabledLabel = itemShowcaseOnly
      ? 'Preview'
      : !item.isAvailable
      ? 'Sold out'
      : !shop.isOpen
      ? 'Closed'
      : 'Unavailable';

    return (
      <FoodCard
        key={item._id}
        item={item.shop ? item : { ...item, shop }}
        variant="menu"
        eager={idx < 6}
        cartQuantity={getItemCartQty(item._id)}
        onAction={handleAddDish}
        onIncrement={handleIncrementDish}
        onDecrement={handleDecrementDish}
        disabled={addDisabled}
        disabledLabel={disabledLabel}
      />
    );
  };

  const renderOrderToggle = (tone = 'light', className = '') => (
    <div
      role="radiogroup"
      aria-label="How would you like your order?"
      className={`inline-flex p-1 rounded-full ${
        tone === 'glass'
          ? 'bg-white/15 backdrop-blur-xl ring-1 ring-white/25'
          : 'bg-[#F1EEEA]'
      } ${className}`}
    >
      {ORDER_TYPES.map(({ value, label, Icon }) => {
        const active = orderType === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setOrderType(value)}
            className={`flex-1 inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full text-[14px] font-semibold whitespace-nowrap transition-all duration-300 ease-airy focus-ring ${
              active
                ? 'bg-white text-[#1F1B18] shadow-[0_4px_14px_-4px_rgba(0,0,0,0.3)]'
                : tone === 'glass'
                ? 'text-white/85 hover:text-white'
                : 'text-[#7A736D] hover:text-[#1F1B18]'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={2} />
            {label}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBFAF8] text-[#1F1B18] pb-28 lg:pb-24">
      <div className="container-wide">
        <div className="pt-3 sm:pt-6">
          <Link
            to="/student/shops"
            className="group inline-flex items-center min-h-[44px] gap-1.5 text-[14px] font-medium text-[#7A736D] hover:text-[#1F1B18] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
            All kitchens
          </Link>
        </div>

        {/* Hero */}
        <header className="relative mt-2 sm:mt-4 min-h-[240px] sm:min-h-[290px] lg:h-[330px] rounded-[24px] sm:rounded-[28px] overflow-hidden bg-[#2A2420] isolate animate-fade-in flex flex-col justify-end">
          <img
            src={visual.src}
            alt=""
            style={{ objectPosition: visual.objectPosition }}
            className="absolute inset-0 -z-10 w-full h-full object-cover scale-[1.02]"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_FOOD_IMAGE;
            }}
          />
          <div
            className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(18,12,8,0.88)_0%,rgba(18,12,8,0.62)_38%,rgba(18,12,8,0.12)_72%,rgba(18,12,8,0)_100%)]"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-2/3 -z-10 bg-gradient-to-t from-[rgba(18,12,8,0.7)] to-transparent"
            aria-hidden="true"
          />

          <div className="w-full p-5 sm:p-8 lg:p-10">
            <div className="flex items-end justify-between gap-6">
              <div className="min-w-0 max-w-2xl text-white">
                <p className="inline-flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-semibold uppercase tracking-[0.14em] text-white/75">
                  <MapPin className="w-3.5 h-3.5" strokeWidth={2.2} />
                  {placeName}
                </p>
                <h1 className="mt-1.5 sm:mt-2 font-display font-extrabold text-white text-[28px] min-[390px]:text-[34px] sm:text-[46px] lg:text-[56px] leading-[1.02] tracking-[-0.035em]">
                  {shop.name}
                </h1>
                {shop.description && (
                  <p className="mt-3 text-[14.5px] sm:text-[15.5px] text-white/80 leading-relaxed line-clamp-2 max-w-xl">
                    {shop.description}
                  </p>
                )}

                <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                  <span
                    className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full backdrop-blur-md ring-1 ${
                      shop.isOpen
                        ? 'bg-[#16A34A]/90 ring-white/20 text-white'
                        : 'bg-white/15 ring-white/25 text-white'
                    }`}
                  >
                    <span className="relative flex w-1.5 h-1.5" aria-hidden="true">
                      {shop.isOpen && (
                        <span className="absolute inset-0 rounded-full bg-white animate-ping opacity-70" />
                      )}
                      <span className="relative w-1.5 h-1.5 rounded-full bg-white" />
                    </span>
                    {shop.isOpen ? 'Open now' : 'Closed'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/15 backdrop-blur-md ring-1 ring-white/25 text-white tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#FFC24B] text-[#FFC24B]" />
                    {displayRating}
                  </span>
                  <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/15 backdrop-blur-md ring-1 ring-white/25 text-white tabular-nums">
                    <Clock className="w-3.5 h-3.5" strokeWidth={2.2} />
                    Ready in ~{prepTime} min
                  </span>
                </div>
              </div>

              {renderOrderToggle('glass', 'hidden md:inline-flex shrink-0')}
            </div>
          </div>
        </header>

        {/* Mobile order toggle */}
        <div className="mt-4 md:hidden">{renderOrderToggle('light', 'w-full')}</div>

        <div className="mt-6 flex gap-8 xl:gap-12 items-start">
          {/* Menu */}
          <div className="flex-1 min-w-0">
            {/* Sticky menu bar */}
            <div className="sticky top-[60px] md:top-[76px] z-30 -mx-4 px-4 sm:-mx-2 sm:px-2 bg-[#FBFAF8]/95 backdrop-blur-xl">
              <div className="flex items-center gap-2 sm:gap-3 py-3">
                <div ref={menuWrapRef} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className={`group inline-flex items-center gap-1.5 sm:gap-2.5 h-11 px-3 sm:pl-4 sm:pr-3.5 rounded-full text-[14px] font-semibold transition-all duration-200 focus-ring active:scale-[0.98] ${
                      menuOpen
                        ? 'bg-[#1F1B18] text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                        : 'bg-white text-[#1F1B18] ring-1 ring-[#EFECE8] hover:ring-[#E2DDD8]'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>Menu</span>
                    {activeSection && (
                      <span
                        className={`hidden sm:inline-flex items-center gap-2 max-w-[140px] font-medium transition-colors ${
                          menuOpen ? 'text-white/60' : 'text-[#A39B94]'
                        }`}
                      >
                        <span className={`w-px h-3.5 ${menuOpen ? 'bg-white/20' : 'bg-[#E7E2DD]'}`} aria-hidden="true" />
                        <span key={activeSection} className="truncate animate-fade-in">{activeSection}</span>
                      </span>
                    )}
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${menuOpen ? 'rotate-180 text-white/70' : 'text-[#A39B94]'}`}
                      strokeWidth={2.2}
                    />
                  </button>

                  <div
                    role="menu"
                    aria-label="Menu sections"
                    className={`absolute left-0 top-[calc(100%+8px)] w-[272px] max-w-[calc(100vw-2rem)] origin-top-left rounded-[20px] bg-white ring-1 ring-[#EFECE8] shadow-[0_24px_48px_-16px_rgba(31,27,24,0.22)] transition-all duration-200 ease-out ${
                      menuOpen
                        ? 'opacity-100 scale-100 translate-y-0'
                        : 'opacity-0 scale-[0.97] -translate-y-1 pointer-events-none'
                    }`}
                  >
                    <div className="flex items-baseline justify-between px-4 pt-3.5 pb-2">
                      <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#A39B94]">Menu</span>
                      <span className="text-[12px] text-[#A39B94] tabular-nums">{menu.length} dishes</span>
                    </div>
                    <div className="max-h-[min(60vh,420px)] overflow-y-auto scrollbar-none px-1.5 pb-1.5">
                      {allCategories.map((cat) => {
                        const active = activeSection === cat;
                        const available = visibleCategories.has(cat);
                        return (
                          <button
                            type="button"
                            role="menuitem"
                            key={cat}
                            tabIndex={menuOpen ? 0 : -1}
                            disabled={!available}
                            aria-current={active ? 'true' : undefined}
                            onClick={() => {
                              setMenuOpen(false);
                              jumpTo(cat);
                            }}
                            className={`w-full flex items-center gap-3 h-11 px-3 rounded-xl text-left text-[14px] transition-colors duration-150 focus:outline-none focus-visible:bg-[#F4F2EF] ${
                              active
                                ? 'bg-[#F4F2EF] text-[#1F1B18] font-semibold'
                                : available
                                ? 'text-[#4A443F] hover:bg-[#F8F6F4] hover:text-[#1F1B18]'
                                : 'text-[#C9C3BD] cursor-not-allowed'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${active ? 'bg-[#E23744]' : 'bg-transparent'}`}
                              aria-hidden="true"
                            />
                            <span className="flex-1 truncate">{cat}</span>
                            <span className="text-[12.5px] font-medium text-[#B0A8A1] tabular-nums">
                              {menuCountByCategory[cat]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A39B94] w-4 h-4 pointer-events-none" />
                  <input
                    type="search"
                    placeholder="Search dishes"
                    aria-label={`Search in ${shop.name}`}
                    className="w-full h-11 pl-9 sm:pl-10 pr-9 bg-white rounded-full ring-1 ring-[#EFECE8] focus:ring-2 focus:ring-[#1F1B18] text-[16px] sm:text-[14px] placeholder-[#A39B94] focus:outline-none transition-shadow [&::-webkit-search-cancel-button]:hidden"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#7A736D] hover:bg-[#F4F2EF]"
                      aria-label="Clear dish search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <span
                  className="inline-flex items-center justify-center gap-2 h-11 w-10 sm:w-auto sm:px-4 rounded-full bg-[#ECFDF3] ring-1 ring-[#BBF7D0] text-[13.5px] font-semibold text-[#15803D] shrink-0"
                  title="Pure vegetarian kitchen"
                >
                  <VegMark />
                  <span className="hidden sm:inline">Veg</span>
                </span>
              </div>
            </div>

            {isShowcaseMenu && (
              <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#FFF7E8] ring-1 ring-[#F6E3BC] px-4 py-3">
                <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0">
                  <Info className="w-4 h-4 text-[#B7791F]" />
                </span>
                <p className="text-[13.5px] text-[#7A5418] leading-snug">
                  <span className="font-semibold">Preview menu.</span> Ordering opens once this kitchen goes live.
                </p>
              </div>
            )}

            {filteredMenu.length === 0 ? (
              <div className="py-24 text-center">
                <div className="mx-auto w-14 h-14 rounded-full bg-white ring-1 ring-[#EFECE8] flex items-center justify-center">
                  <Search className="w-5 h-5 text-[#A39B94]" />
                </div>
                <p className="mt-4 font-display font-bold text-[18px]">No matching dishes</p>
                <p className="mt-1 text-[14px] text-[#7A736D]">Try a different word.</p>
              </div>
            ) : (
              <div className="space-y-12 pt-6">
                {sections.map(([title, items]) => (
                  <section
                    key={title}
                    ref={(el) => {
                      sectionRefs.current[title] = el;
                    }}
                    aria-labelledby={`menu-${title}`}
                  >
                    <div className="mb-5 flex items-center gap-4">
                      <h2
                        id={`menu-${title}`}
                        className="font-display font-extrabold text-[22px] sm:text-[24px] tracking-[-0.025em] text-[#1F1B18]"
                      >
                        {title}
                      </h2>
                      <span className="text-[13px] font-semibold text-[#A39B94] tabular-nums">
                        {items.length} {items.length === 1 ? 'dish' : 'dishes'}
                      </span>
                      <span className="flex-1 h-px bg-[#EFECE8]" aria-hidden="true" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                      {items.map(renderCard)}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>

          {/* Pre-order tray — stays in view while scrolling */}
          <aside className="hidden lg:block w-[340px] xl:w-[360px] shrink-0 sticky top-[96px] self-start pt-3.5">
            <div className="rounded-[26px] bg-white ring-1 ring-[#EFECE8] overflow-hidden">
              <div className="px-6 pt-6 pb-5 border-b border-[#F4F2EF]">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-extrabold text-[19px] tracking-[-0.02em]">Your tray</h3>
                  {cartItemCount > 0 && (
                    <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-[#FFF1F2] text-[#E23744] text-[12px] font-bold tabular-nums">
                      {cartItemCount} item{cartItemCount !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] text-[#7A736D]">
                  {orderType === 'DINE_IN' ? (
                    <UtensilsCrossed className="w-3.5 h-3.5" />
                  ) : (
                    <ShoppingBag className="w-3.5 h-3.5" />
                  )}
                  {orderTypeLabel} · ready in ~{prepTime} min
                </p>
              </div>

              {cart.items.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <div className="relative mx-auto w-[88px] h-[88px]">
                    <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_30%,#FFE9EB,#FFF6F0_70%)]" />
                    <div className="absolute inset-[14px] rounded-full bg-white ring-1 ring-[#F4E4E5] flex items-center justify-center">
                      <ShoppingBag className="w-6 h-6 text-[#E23744]" strokeWidth={1.8} />
                    </div>
                  </div>
                  <p className="mt-5 font-display font-bold text-[16px]">Your tray is empty</p>
                  <p className="mt-1.5 text-[13.5px] text-[#7A736D] leading-relaxed max-w-[230px] mx-auto">
                    Pre-order now and skip the queue — it&apos;ll be hot when you walk in.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="px-6 py-2 max-h-[calc(100vh-430px)] min-h-[64px] overflow-y-auto divide-y divide-[#F4F2EF]">
                    {cart.items.map((i) => (
                      <li key={i.menuItemId} className="flex items-center justify-between gap-3 py-3.5 animate-rise-in">
                        <div className="min-w-0 flex-1 flex items-start gap-2.5">
                          <VegMark
                            isVeg={menu.find((m) => m._id === i.menuItemId)?.isVeg !== false}
                            className="mt-[4px]"
                          />
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold leading-snug line-clamp-1">{i.name}</p>
                            <p className="mt-0.5 text-[13px] text-[#7A736D] tabular-nums">₹{i.subtotal}</p>
                          </div>
                        </div>
                        <div className="inline-flex items-center h-8 rounded-full bg-[#F4F2EF] shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              i.quantity <= 1 ? removeFromCart(i.menuItemId) : updateQuantity(i.menuItemId, -1)
                            }
                            className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center transition-colors"
                            aria-label={`Decrease ${i.name}`}
                          >
                            <Minus className="w-3 h-3" strokeWidth={2.75} />
                          </button>
                          <span className="min-w-[14px] text-center text-[13px] font-bold tabular-nums">
                            {i.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(i.menuItemId, 1)}
                            className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center transition-colors"
                            aria-label={`Increase ${i.name}`}
                          >
                            <Plus className="w-3 h-3" strokeWidth={2.75} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="px-6 pt-4 pb-6 bg-[#FBFAF8] border-t border-[#F4F2EF]">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[14px] text-[#7A736D]">Subtotal</span>
                      <span className="font-display font-extrabold text-[24px] tracking-[-0.02em] tabular-nums">
                        ₹{cartTotal}
                      </span>
                    </div>
                    <Link
                      to="/student/cart"
                      className="group mt-4 w-full h-[52px] inline-flex items-center justify-between pl-6 pr-2 rounded-full bg-[#E23744] hover:bg-[#C81E2E] text-white font-semibold text-[15px] transition-colors"
                    >
                      Checkout · {orderTypeLabel}
                      <span className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>

        {/* Mobile tray bar */}
        {cartItemCount > 0 && (
          <div className="lg:hidden fixed bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-4 z-40 bg-[#1F1B18] text-white rounded-full pl-5 pr-2 py-2 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.45)] flex items-center justify-between gap-3 animate-sheet-up">
            <div className="leading-tight">
              <p className="font-display font-extrabold text-[17px] tabular-nums">₹{cartTotal}</p>
              <p className="text-[12px] text-white/60">
                {cartItemCount} item{cartItemCount !== 1 ? 's' : ''} · {orderTypeLabel}
              </p>
            </div>
            <Link
              to="/student/cart"
              className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#E23744] hover:bg-[#C81E2E] text-[14px] font-semibold transition-colors"
            >
              View tray <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopDetails;
