import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { useSavedItems } from '../../hooks/useSavedItems';
import { getOrderPreference, setOrderPreference } from '../../utils/orderPreference';
import { AUTHENTIC_MENUS } from '../../data/authenticMenus';
import { VegMark } from '../../components/common/CardBits';
import MenuDishCard from '../../components/student/MenuDishCard';
import TrayArtwork from '../../components/student/TrayArtwork';
import {
  FALLBACK_FOOD_IMAGE,
  getDishVisual,
  getKitchenVisual,
  getOutletHighlights,
} from '../../utils/foodVisuals';

const ORDER_TYPES = [
  { value: 'DINE_IN', label: 'Dine in' },
  { value: 'TAKEAWAY', label: 'Takeaway' },
];

const SPY_TRIGGER_RATIO = 0.32;
const APPLE_SPRING = { type: 'spring', stiffness: 480, damping: 36, mass: 0.65 };
const SCROLL_SPRING = { stiffness: 340, damping: 27, mass: 0.45, restDelta: 0.0005 };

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
  if (target.includes('soyachaap') || target.includes('amritsari')) {
    return { outletName: 'Soya Chaap Amritsari Kulcha', items: AUTHENTIC_MENUS['Soya Chaap Amritsari Kulcha'] };
  }
  if (target.includes('basant')) return { outletName: 'Basant Ice Cream', items: AUTHENTIC_MENUS['Basant Ice Cream'] };
  if (target.includes('southcity') || target.includes('southcentre')) {
    return { outletName: 'South City Café', items: AUTHENTIC_MENUS['South City Café'] };
  }
  if (target.includes('belgian') || target.includes('waffle')) {
    return { outletName: 'Belgian Waffle', items: AUTHENTIC_MENUS['Belgian Waffle'] };
  }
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

/* ───────────────────── Clean sliding Dine-in / Takeaway switch ───────────────────── */

const OrderModeSwitch = ({ value, onChange, block = false, className = '' }) => {
  const activeIndex = Math.max(
    ORDER_TYPES.findIndex((t) => t.value === value),
    0
  );

  return (
    <div
      role="radiogroup"
      aria-label="Order type"
      className={`relative grid grid-cols-2 p-[3px] rounded-full bg-[#F4F4F4] ring-1 ring-inset ring-black/[0.03] ${
        block ? 'w-full' : ''
      } ${className}`}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ x: `${activeIndex * 100}%` }}
        transition={APPLE_SPRING}
        className="absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-white ring-1 ring-black/[0.045] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_1px_rgba(0,0,0,0.04)]"
      />
      {ORDER_TYPES.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`relative z-[1] h-[34px] px-3 rounded-full text-[13px] sm:text-[13.5px] whitespace-nowrap transition-colors duration-200 focus-ring ${
              active
                ? 'font-semibold text-[#222222]'
                : 'font-medium text-[#6A6A6A] hover:text-[#222222]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

/* ───────────────────── Minimal Menu Category Button + Popover ───────────────────── */

const MenuCategoryButton = ({
  categories,
  countsByCategory,
  visibleCategories,
  activeSection,
  onSelect,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const onMenuKeyDown = (e) => {
    const items = itemRefs.current.filter((el) => el && !el.disabled);
    if (items.length === 0) return;
    const idx = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 h-10 pl-3.5 pr-3 rounded-full border text-[13.5px] transition-[background-color,border-color,color,box-shadow,transform] duration-200 focus-ring active:scale-[0.97] ${
          open
            ? 'bg-[#222222] border-[#222222] text-white shadow-[0_6px_18px_-4px_rgba(0,0,0,0.22)]'
            : 'bg-white border-[#E4E4E4] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#C6C6C6] hover:bg-[#FAFAFA] text-[#222222]'
        }`}
      >
        <BookOpen className="w-[15px] h-[15px] shrink-0" strokeWidth={2} />
        <span className="font-semibold tracking-[-0.01em]">Menu</span>
        {activeSection && (
          <span className="hidden lg:inline-flex items-center gap-1.5 min-w-0 font-normal">
            <span
              className={`transition-colors ${open ? 'text-white/40' : 'text-[#C6C6C6]'}`}
              aria-hidden="true"
            >
              ·
            </span>
            <span className="relative inline-grid overflow-hidden py-0.5 -my-0.5 max-w-[78px] xl:max-w-[120px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={activeSection}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className={`block truncate transition-colors ${
                    open ? 'text-white/80' : 'text-[#6A6A6A]'
                  }`}
                >
                  {activeSection}
                </motion.span>
              </AnimatePresence>
            </span>
          </span>
        )}
        <ChevronDown
          className={`w-[15px] h-[15px] shrink-0 transition-transform duration-200 ease-airy ${
            open ? 'rotate-180 text-white/75' : 'text-[#767676]'
          }`}
          strokeWidth={2.2}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Menu sections"
            onKeyDown={onMenuKeyDown}
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={APPLE_SPRING}
            style={{ transformOrigin: 'top left' }}
            className="absolute left-0 top-[calc(100%+8px)] z-50 w-[264px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white/95 backdrop-blur-xl border border-black/[0.08] shadow-[0_16px_44px_-12px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.04)] p-1.5"
          >
            <div className="max-h-[min(60vh,380px)] overflow-y-auto overscroll-contain scrollbar-none space-y-0.5">
              {categories.map((cat, idx) => {
                const active = activeSection === cat;
                const available = visibleCategories.has(cat);
                return (
                  <button
                    key={cat}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    disabled={!available}
                    onClick={() => {
                      setOpen(false);
                      onSelect(cat);
                    }}
                    className={`w-full flex items-center justify-between gap-3 h-10 px-3 rounded-xl text-left text-[14px] transition-colors outline-none focus-visible:bg-[#F3F3F3] ${
                      active
                        ? 'bg-[#F4F4F4] text-[#222222] font-semibold'
                        : available
                        ? 'text-[#484848] hover:bg-[#F7F7F7] hover:text-[#222222]'
                        : 'text-[#CCCCCC] cursor-not-allowed'
                    }`}
                  >
                    <span className="truncate">{cat}</span>
                    <span className="inline-flex items-center gap-2 shrink-0">
                      <span className="text-[12.5px] font-medium text-[#8C8C8C] tabular-nums">
                        {countsByCategory[cat]}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#222222]" strokeWidth={2.5} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ───────────────────── Kitchen Detail Page ───────────────────── */

const ShopDetails = () => {
  const { shopId } = useParams();
  const { addToCart, updateQuantity, removeFromCart, clearCart, cart, cartTotal } = useCart();
  const { isSaved, toggle: toggleSaved } = useSavedItems('kitchens');

  const [shop, setShop] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [orderType, setOrderTypeState] = useState(() => getOrderPreference() || 'DINE_IN');
  const [isCompact, setIsCompact] = useState(false);

  const heroRef = useRef(null);
  const stickyBarRef = useRef(null);
  const leftZoneRef = useRef(null);
  const identityRef = useRef(null);
  const controlsRef = useRef(null);
  const isCompactRef = useRef(false);
  const sectionRefs = useRef({});
  const spyLockRef = useRef(false);
  const spyUnlockTimer = useRef(0);

  // Scroll-linked Apple-like header choreography (pure GPU transform + opacity, zero layout reflow)
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const heroHeightMV = useMotionValue(116);
  const slideTargetMV = useMotionValue(0);

  const rawProgress = useTransform([scrollY, heroHeightMV], ([y, h]) =>
    Math.min(1, Math.max(0, y / Math.max(h, 40)))
  );
  const smoothProgress = useSpring(rawProgress, SCROLL_SPRING);
  const progress = prefersReducedMotion ? rawProgress : smoothProgress;

  // Non-overlapping staggered curves:
  // 1. Hero cleanly dissolves (0 -> 0.46) before touching Navbar
  // 2. Menu + Search glide smoothly rightward first (0.05 -> 0.74) to open the runway
  // 3. Compact identity arrives softly into the vacated space (0.64 -> 1.0) — zero overlap at any scroll offset
  // 4. Single subtle hairline fades in right as the bar docks (0.76 -> 1.0)
  const heroOpacity = useTransform(progress, [0, 0.46], [1, 0]);
  const heroScale = useTransform(progress, [0, 0.5], [1, 0.965]);
  const heroY = useTransform(progress, [0, 0.5], [0, 10]);

  const controlsX = useTransform([progress, slideTargetMV], ([p, target]) => {
    if (target <= 0) return 0;
    const t = Math.min(1, Math.max(0, (p - 0.05) / 0.69));
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return eased * target;
  });

  const identityOpacity = useTransform(progress, [0.64, 0.96], [0, 1]);
  const identityY = useTransform(progress, [0.64, 1], [-8, 0]);
  const identityScale = useTransform(progress, [0.64, 1], [0.96, 1]);
  const hairlineOpacity = useTransform(progress, [0.76, 1], [0, 1]);

  useMotionValueEvent(progress, 'change', (latest) => {
    setIsCompact((prev) => {
      const next = !prev && latest >= 0.68 ? true : prev && latest <= 0.58 ? false : prev;
      isCompactRef.current = next;
      return next;
    });
  });

  const setOrderType = useCallback((value) => {
    setOrderTypeState(value);
    setOrderPreference(value);
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const getSpyOffset = useCallback(() => {
    const isDesktop = window.innerWidth >= 768;
    const navHeight = isDesktop ? 76 : 60;
    const barHeight = stickyBarRef.current?.offsetHeight || 60;
    const mobileExtra = !isDesktop && !isCompactRef.current ? 44 : 0;
    return Math.round(navHeight + barHeight + mobileExtra + 20);
  }, []);

  useEffect(() => {
    let active = true;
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
            image: FALLBACK_FOOD_IMAGE,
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

        if (active) {
          setShop(currentShop);
          setMenu(menuItems);
        }
      } catch {
        const { outletName, items } = resolveAuthenticMenu(shopId);
        if (active) {
          setShop({
            _id: shopId,
            name: outletName,
            location: 'Campus Café',
            description: `Authentic ${outletName} showcase menu.`,
            image: FALLBACK_FOOD_IMAGE,
            estimatedPreparationTime: 10,
            rating: '4.8',
            isOpen: true,
            isShowcaseOnly: true,
            isOrderable: false,
            foodCourtId: { name: 'Campus Café' },
          });
          setMenu(markShowcaseItems(items));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchShopAndMenu();
    return () => {
      active = false;
    };
  }, [shopId]);

  // O(1) lookups for cart quantities & menu records
  const menuById = useMemo(() => {
    const map = new Map();
    for (const item of menu) {
      map.set(item._id, item);
    }
    return map;
  }, [menu]);

  const cartQtyById = useMemo(() => {
    const map = new Map();
    for (const item of cart.items) {
      map.set(item.menuItemId, item.quantity);
    }
    return map;
  }, [cart.items]);

  const hasNonVeg = useMemo(() => menu.some((item) => item.isVeg === false), [menu]);

  const handleAddDish = useCallback(
    (item) => {
      if (shop?.isShowcaseOnly === true || isShowcaseItem(item)) return;
      if (!item.isAvailable || !shop?.isOpen) return;
      addToCart(item, shopId);
    },
    [shop?.isShowcaseOnly, shop?.isOpen, addToCart, shopId]
  );

  const handleIncrementDish = useCallback(
    (item) => {
      const id = item._id || item.menuItemId;
      const current = cartQtyById.get(id) || 0;
      if (current === 0) {
        handleAddDish(item);
      } else {
        updateQuantity(id, 1);
      }
    },
    [cartQtyById, handleAddDish, updateQuantity]
  );

  const handleDecrementDish = useCallback(
    (item) => {
      const id = item._id || item.menuItemId;
      const current = cartQtyById.get(id) || 0;
      if (current <= 1) {
        removeFromCart(id);
      } else {
        updateQuantity(id, -1);
      }
    },
    [cartQtyById, removeFromCart, updateQuantity]
  );

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      if (vegOnly && item.isVeg === false) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q)
      );
    });
  }, [menu, searchQuery, vegOnly]);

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

  const { allCategories, countsByCategory } = useMemo(() => {
    const counts = {};
    const list = [];
    for (const item of menu) {
      const key = item.category || 'More';
      if (!(key in counts)) {
        list.push(key);
        counts[key] = 0;
      }
      counts[key] += 1;
    }
    return { allCategories: list, countsByCategory: counts };
  }, [menu]);

  const visibleCategories = useMemo(() => new Set(sections.map(([title]) => title)), [sections]);
  const sectionKey = sections.map(([t]) => t).join('|');

  // Measure hero height & compact identity runway so GPU transforms land pixel-perfectly on every screen size
  useEffect(() => {
    if (loading || !shop) return undefined;

    const measure = () => {
      const hero = heroRef.current;
      if (hero) {
        const h = Math.round(hero.offsetHeight);
        if (h > 0) heroHeightMV.set(h);
      }

      const isDesktop = window.innerWidth >= 768;
      if (!isDesktop) {
        slideTargetMV.set(0);
      } else {
        const identity = identityRef.current;
        const leftZone = leftZoneRef.current;
        const controls = controlsRef.current;
        if (identity && leftZone && controls) {
          const gap = window.innerWidth >= 1280 ? 24 : window.innerWidth >= 1024 ? 18 : 14;
          const idW = Math.ceil(identity.offsetWidth);
          const maxSafe = Math.max(0, leftZone.clientWidth - controls.offsetWidth);
          slideTargetMV.set(Math.min(idW + gap, maxSafe));
        }
      }

      const ratio = window.scrollY / Math.max(heroHeightMV.get(), 40);
      const compactNow = ratio >= 0.68;
      isCompactRef.current = compactNow;
      setIsCompact(compactNow);
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (heroRef.current) ro.observe(heroRef.current);
    if (identityRef.current) ro.observe(identityRef.current);
    if (leftZoneRef.current) ro.observe(leftZoneRef.current);
    if (controlsRef.current) ro.observe(controlsRef.current);
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [loading, shop, allCategories.length, hasNonVeg, heroHeightMV, slideTargetMV]);

  // Scroll-spy for the active section shown in the Menu button
  useEffect(() => {
    if (!sectionKey) return undefined;
    const titles = sectionKey.split('|');

    const compute = () => {
      const offset = getSpyOffset();
      const trigger = Math.max(offset + 12, window.innerHeight * SPY_TRIGGER_RATIO);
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

    const onScroll = () => {
      if (spyLockRef.current) {
        clearTimeout(spyUnlockTimer.current);
        spyUnlockTimer.current = setTimeout(() => {
          spyLockRef.current = false;
          apply();
        }, 120);
        return;
      }
      apply();
    };

    setActiveSection(compute());
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      clearTimeout(spyUnlockTimer.current);
    };
  }, [sectionKey, getSpyOffset]);

  const jumpTo = useCallback(
    (title) => {
      const el = sectionRefs.current[title];
      if (!el) return;
      setActiveSection(title);
      spyLockRef.current = true;
      clearTimeout(spyUnlockTimer.current);
      spyUnlockTimer.current = setTimeout(() => {
        spyLockRef.current = false;
      }, 1000);
      const top = el.getBoundingClientRect().top + window.scrollY - getSpyOffset();
      window.scrollTo({ top, behavior: 'smooth' });
    },
    [getSpyOffset]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="container-wide pt-5 sm:pt-7 animate-pulse">
          <div className="pb-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-[#F2F2F2]" />
            <div className="w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] rounded-[18px] bg-[#F2F2F2]" />
            <div className="space-y-2.5">
              <div className="h-7 w-48 rounded-lg bg-[#F2F2F2]" />
              <div className="h-4 w-44 rounded bg-[#F2F2F2]" />
            </div>
          </div>

          <div className="pt-2 pb-3 flex items-center justify-between gap-3 lg:gap-5 xl:gap-16">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="h-10 w-36 rounded-full bg-[#F2F2F2]" />
              <div className="h-10 flex-1 sm:flex-none sm:w-[236px] md:w-[178px] lg:w-[196px] xl:w-[258px] rounded-full bg-[#F2F2F2]" />
            </div>
            <div className="hidden md:flex items-center gap-2 md:w-[236px] lg:w-[356px] xl:w-[384px]">
              <div className="h-10 flex-1 rounded-full bg-[#F2F2F2]" />
              <div className="w-10 h-10 rounded-full bg-[#F2F2F2]" />
            </div>
          </div>

          <div className="mt-5 lg:grid lg:grid-cols-[minmax(0,1fr)_356px] xl:grid-cols-[minmax(0,1fr)_384px] lg:gap-12 xl:gap-16">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-8">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i}>
                  <div className="aspect-[4/3] rounded-[16px] bg-[#F2F2F2]" />
                  <div className="mt-3 h-4 w-3/4 rounded bg-[#F2F2F2]" />
                  <div className="mt-2 h-4 w-1/3 rounded bg-[#F2F2F2]" />
                </div>
              ))}
            </div>
            <div className="hidden lg:block h-[340px] rounded-[30px] bg-[#F3F1EC]" />
          </div>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-[60vh] bg-white flex flex-col items-center justify-center text-center px-6">
        <p className="text-[20px] font-semibold tracking-[-0.02em] text-[#222222]">Kitchen not found</p>
        <Link to="/student/shops" className="mt-4 btn-secondary text-[14px]">
          <ArrowLeft className="w-4 h-4" /> Kitchens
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
  const prepTime = shop.estimatedPreparationTime || 10;
  const visual = getKitchenVisual(shop, 900);
  const placeName = shop.foodCourtId?.name || shop.location || 'Campus Café';
  const cartItemCount = cart.items.reduce((s, i) => s + i.quantity, 0);
  const isDifferentShop = Boolean(cart.shopId && cart.items.length > 0 && String(cart.shopId) !== String(shopId));
  const saved = isSaved(shop._id || shopId);

  return (
    <div className="min-h-screen bg-white text-[#222222] pb-28 lg:pb-24">
      {/* Editorial kitchen hero — gracefully recedes as scroll hands off to compact identity */}
      <div className="container-wide">
        <header ref={heroRef} className="pt-5 sm:pt-7 pb-3 sm:pb-4">
          <motion.div
            style={{
              opacity: heroOpacity,
              scale: heroScale,
              y: heroY,
              transformOrigin: 'left center',
            }}
          >
            <div className="flex items-center justify-between gap-2.5 sm:gap-4">
              <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
                <Link
                  to="/student/shops"
                  aria-label="Back to kitchens"
                  title="Back to kitchens"
                  className="group shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#E4E4E4] bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#C6C6C6] hover:bg-[#FAFAFA] active:scale-[0.94] flex items-center justify-center transition-all duration-200 focus-ring"
                >
                  <ArrowLeft
                    className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] transition-transform duration-200 ease-airy group-hover:-translate-x-0.5"
                    strokeWidth={2.2}
                  />
                </Link>

                <div className="relative shrink-0 w-[56px] h-[56px] sm:w-[72px] sm:h-[72px] rounded-[16px] sm:rounded-[20px] overflow-hidden bg-[#F5F4F1] shadow-[0_2px_10px_-3px_rgba(0,0,0,0.1)]">
                  <img
                    src={visual.src}
                    alt={shop.name}
                    style={{ objectPosition: visual.objectPosition }}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_FOOD_IMAGE;
                    }}
                    className={`w-full h-full object-cover ${!shop.isOpen ? 'grayscale-[50%] opacity-80' : ''}`}
                  />
                  <div
                    className="pointer-events-none absolute inset-0 rounded-[16px] sm:rounded-[20px] ring-1 ring-inset ring-black/[0.06]"
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <h1 className="text-[22px] sm:text-[32px] font-bold tracking-[-0.035em] leading-[1.08] text-[#222222] truncate">
                      {shop.name}
                    </h1>
                    {!shop.isOpen && (
                      <span className="shrink-0 h-6 px-2.5 rounded-full bg-[#222222] text-white text-[12px] font-medium inline-flex items-center">
                        Closed
                      </span>
                    )}
                  </div>

                  <div className="mt-1 sm:mt-1.5 flex items-center gap-x-1.5 sm:gap-x-2 text-[12.5px] sm:text-[14px] text-[#6A6A6A] min-w-0">
                    <span className="truncate">{placeName}</span>
                    <span className="text-[#C8C8C8] shrink-0" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#222222] font-medium tabular-nums shrink-0">
                      <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-[#222222] text-[#222222]" />
                      {displayRating}
                    </span>
                    {shop.isOpen && (
                      <>
                        <span className="text-[#C8C8C8] shrink-0" aria-hidden="true">·</span>
                        <span className="tabular-nums shrink-0 whitespace-nowrap">~{prepTime} min</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Mobile save button */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => toggleSaved(shop._id || shopId)}
                aria-pressed={saved}
                aria-label={saved ? `Remove ${shop.name} from saved` : `Save ${shop.name}`}
                className="md:hidden shrink-0 w-9 h-9 rounded-full border border-[#E4E4E4] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#C6C6C6] flex items-center justify-center transition-colors focus-ring"
              >
                <Heart
                  className={`w-[17px] h-[17px] ${saved ? 'animate-heart-pop' : ''}`}
                  fill={saved ? '#E23744' : 'none'}
                  stroke={saved ? '#E23744' : '#222222'}
                  strokeWidth={2}
                />
              </motion.button>
            </div>

            {/* Mobile Dine in / Takeaway switch — lives in hero so it scrolls away cleanly with zero sticky jank */}
            <div className="md:hidden mt-3.5">
              <OrderModeSwitch value={orderType} onChange={setOrderType} block />
            </div>
          </motion.div>
        </header>
      </div>

      {/* Full-bleed unified sticky command bar: docks seamlessly under Navbar with a SINGLE subtle hairline */}
      <div
        ref={stickyBarRef}
        className="sticky top-[60px] md:top-[76px] z-40 bg-white"
      >
        <div className="container-wide pt-2 pb-3">
          {/* Mobile compact scrolled identity strip */}
          <AnimatePresence initial={false}>
            {isCompact && (
              <motion.div
                key="mobile-compact-identity"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.6 }}
                className="md:hidden overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Link
                      to="/student/shops"
                      aria-label="Back to kitchens"
                      className="shrink-0 w-8 h-8 rounded-full border border-[#E4E4E4] bg-white text-[#222222] flex items-center justify-center active:scale-[0.94] transition-transform focus-ring"
                    >
                      <ArrowLeft className="w-4 h-4" strokeWidth={2.2} />
                    </Link>
                    <button
                      type="button"
                      onClick={scrollToTop}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left focus-ring rounded-lg"
                    >
                      <img
                        src={visual.src}
                        alt=""
                        style={{ objectPosition: visual.objectPosition }}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_FOOD_IMAGE;
                        }}
                        className="w-7 h-7 rounded-[8px] object-cover shrink-0 bg-[#F5F4F1] ring-1 ring-inset ring-black/[0.06]"
                      />
                      <span className="text-[15px] font-bold tracking-[-0.02em] text-[#222222] truncate">
                        {shop.name}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setOrderType(orderType === 'DINE_IN' ? 'TAKEAWAY' : 'DINE_IN')}
                      aria-label={`Order mode: ${orderType === 'DINE_IN' ? 'Dine in' : 'Takeaway'}. Tap to switch.`}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-[#F4F4F4] border border-black/[0.04] text-[12px] font-semibold text-[#222222] active:scale-[0.96] transition-transform focus-ring"
                    >
                      <span>{orderType === 'DINE_IN' ? 'Dine in' : 'Takeaway'}</span>
                      <ArrowLeftRight className="w-3 h-3 text-[#6A6A6A]" strokeWidth={2.2} />
                    </button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => toggleSaved(shop._id || shopId)}
                      aria-pressed={saved}
                      aria-label={saved ? `Remove ${shop.name} from saved` : `Save ${shop.name}`}
                      className="w-8 h-8 rounded-full border border-[#E4E4E4] bg-white flex items-center justify-center focus-ring"
                    >
                      <Heart
                        className="w-4 h-4"
                        fill={saved ? '#E23744' : 'none'}
                        stroke={saved ? '#E23744' : '#222222'}
                        strokeWidth={2}
                      />
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Primary unified command row */}
          <div className="flex items-center justify-between gap-3 lg:gap-5 xl:gap-16">
            {/* Left zone: GPU-animated Compact Identity + Sliding Pill Cluster */}
            <div ref={leftZoneRef} className="relative flex items-center flex-1 min-w-0 h-10">
              {/* Desktop compact restaurant identity — zero layout flow impact */}
              <div
                ref={identityRef}
                aria-hidden={!isCompact}
                className={`hidden md:flex items-center shrink-0 absolute left-0 inset-y-0 z-10 ${
                  isCompact ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                <motion.div
                  style={{
                    opacity: identityOpacity,
                    y: identityY,
                    scale: identityScale,
                    transformOrigin: 'left center',
                  }}
                  className="flex items-center"
                >
                  <Link
                    to="/student/shops"
                    aria-label="Back to kitchens"
                    title="Back to kitchens"
                    tabIndex={isCompact ? 0 : -1}
                    className="group shrink-0 w-8 h-8 lg:w-9 lg:h-9 rounded-full border border-[#E4E4E4] bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#C6C6C6] hover:bg-[#FAFAFA] active:scale-[0.94] flex items-center justify-center transition-all duration-200 focus-ring"
                  >
                    <ArrowLeft
                      className="w-[15px] h-[15px] lg:w-4 lg:h-4 transition-transform duration-200 ease-airy group-hover:-translate-x-0.5"
                      strokeWidth={2.2}
                    />
                  </Link>

                  <button
                    type="button"
                    onClick={scrollToTop}
                    tabIndex={isCompact ? 0 : -1}
                    title={`${shop.name} — back to top`}
                    className="group flex items-center gap-2 lg:gap-2.5 ml-2 lg:ml-2.5 min-w-0 text-left rounded-xl hover:opacity-80 active:scale-[0.985] transition-[opacity,transform] duration-150 focus-ring"
                  >
                    <div className="relative shrink-0 w-8 h-8 lg:w-9 lg:h-9 rounded-[9px] lg:rounded-[11px] overflow-hidden bg-[#F5F4F1] shadow-[0_1px_4px_rgba(0,0,0,0.07)]">
                      <img
                        src={visual.src}
                        alt=""
                        style={{ objectPosition: visual.objectPosition }}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_FOOD_IMAGE;
                        }}
                        className={`w-full h-full object-cover ${!shop.isOpen ? 'grayscale-[50%] opacity-80' : ''}`}
                      />
                      <div
                        className="pointer-events-none absolute inset-0 rounded-[9px] lg:rounded-[11px] ring-1 ring-inset ring-black/[0.06]"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 max-w-[100px] lg:max-w-[126px] xl:max-w-[168px]">
                      <p className="text-[14.5px] xl:text-[15px] font-bold tracking-[-0.025em] leading-[1.18] text-[#222222] truncate">
                        {shop.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11.5px] leading-none text-[#717171] whitespace-nowrap tabular-nums">
                        <Star className="w-2.5 h-2.5 fill-[#222222] text-[#222222] shrink-0" />
                        <span className="font-medium text-[#222222]">{displayRating}</span>
                        <span className="text-[#C8C8C8]" aria-hidden="true">·</span>
                        <span>{shop.isOpen ? `~${prepTime} min` : 'Closed'}</span>
                      </p>
                    </div>
                  </button>
                </motion.div>
              </div>

              {/* Menu + Compact Search + optional Veg — silky GPU glide on scroll, zero resize */}
              <motion.div
                ref={controlsRef}
                style={{ x: controlsX }}
                className="flex items-center gap-2 sm:gap-2.5 w-full md:w-auto min-w-0"
              >
                {allCategories.length > 1 && (
                  <MenuCategoryButton
                    categories={allCategories}
                    countsByCategory={countsByCategory}
                    visibleCategories={visibleCategories}
                    activeSection={activeSection}
                    onSelect={jumpTo}
                  />
                )}

                <label
                  className={`group relative block flex-1 min-w-0 sm:flex-none sm:w-[236px] ${
                    hasNonVeg
                      ? 'md:w-[144px] lg:w-[164px] xl:w-[248px]'
                      : 'md:w-[178px] lg:w-[196px] xl:w-[258px]'
                  }`}
                >
                  <span className="sr-only">Search dishes</span>
                  <Search
                    className="w-[15px] h-[15px] text-[#7A7A7A] group-focus-within:text-[#222222] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-200"
                    strokeWidth={2.2}
                  />
                  <input
                    type="search"
                    data-page-search
                    placeholder="Search dishes"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-10 pl-9 pr-8 rounded-full bg-[#F4F4F4] hover:bg-[#ECECEC] focus:bg-white border border-black/[0.035] hover:border-black/[0.06] focus:border-[#222222]/25 focus:ring-[3px] focus:ring-black/[0.05] focus:shadow-[0_2px_10px_rgba(0,0,0,0.06)] text-[13.5px] text-[#222222] placeholder-[#7D7D7D] focus:outline-none transition-[background-color,border-color,box-shadow] duration-200 [&::-webkit-search-cancel-button]:hidden"
                  />
                  <AnimatePresence mode="wait" initial={false}>
                    {searchQuery ? (
                      <motion.button
                        key="clear-search"
                        type="button"
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-[#E6E6E6] active:scale-[0.92] flex items-center justify-center text-[#555555] transition-colors"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                      </motion.button>
                    ) : !searchFocused ? (
                      <motion.kbd
                        key="slash-hint"
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.14 }}
                        className="pointer-events-none hidden xl:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 min-w-[20px] h-5 px-1.5 rounded-[6px] bg-white/90 border border-black/[0.07] text-[11px] font-medium text-[#8C8C8C] shadow-[0_1px_0_rgba(0,0,0,0.03)]"
                      >
                        /
                      </motion.kbd>
                    ) : null}
                  </AnimatePresence>
                </label>

                {hasNonVeg && (
                  <button
                    type="button"
                    onClick={() => setVegOnly((v) => !v)}
                    aria-pressed={vegOnly}
                    aria-label="Vegetarian only"
                    className={`shrink-0 inline-flex items-center justify-center gap-1.5 h-10 px-3 lg:px-3.5 rounded-full border text-[13.5px] font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.97] focus-ring ${
                      vegOnly
                        ? 'bg-[#222222] border-[#222222] text-white shadow-[0_4px_12px_-2px_rgba(0,0,0,0.16)]'
                        : 'bg-white border-[#E4E4E4] shadow-[0_1px_2px_rgba(0,0,0,0.04)] text-[#222222] hover:border-[#C6C6C6] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <VegMark isVeg />
                    <span className="md:hidden lg:inline">Veg</span>
                  </button>
                )}
              </motion.div>
            </div>

            {/* Desktop Dine in / Takeaway switch + Save — rock-solid aligned over the Serving Tray */}
            <div className="hidden md:flex items-center gap-2 shrink-0 md:w-[236px] lg:w-[356px] xl:w-[384px]">
              <OrderModeSwitch value={orderType} onChange={setOrderType} className="flex-1 min-w-0" />
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => toggleSaved(shop._id || shopId)}
                aria-pressed={saved}
                aria-label={saved ? `Remove ${shop.name} from saved` : `Save ${shop.name}`}
                className="shrink-0 w-10 h-10 rounded-full border border-[#E4E4E4] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#C6C6C6] hover:bg-[#FAFAFA] flex items-center justify-center transition-colors focus-ring"
              >
                <Heart
                  className={`w-[17px] h-[17px] ${saved ? 'animate-heart-pop' : ''}`}
                  fill={saved ? '#E23744' : 'none'}
                  stroke={saved ? '#E23744' : '#222222'}
                  strokeWidth={2}
                />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Single subtle horizontal hairline — fades in softly once docked (matches Minute Man) */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: hairlineOpacity }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[#EBEBEB]"
        />
      </div>

      {/* Breathable 2-column workspace: Menu on left, Literal Tray Art on right */}
      <div className="container-wide">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_356px] xl:grid-cols-[minmax(0,1fr)_384px] lg:gap-12 xl:gap-16 items-start">
          {/* Menu column */}
          <div className="min-w-0">
            {isShowcaseMenu && (
              <p className="mt-4 rounded-xl bg-[#F7F7F7] px-4 py-2.5 text-[13px] text-[#6A6A6A]">
                Preview menu · Ordering opens when live
              </p>
            )}

            {filteredMenu.length === 0 ? (
              <div className="py-24 text-center">
                <p className="text-[17px] font-semibold text-[#222222]">No dishes found</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setVegOnly(false);
                  }}
                  className="mt-4 btn-secondary text-[13.5px] min-h-[38px] py-2 px-4"
                >
                  Clear filter
                </button>
              </div>
            ) : (
              <div className="space-y-12 pt-5 sm:pt-6">
                {sections.map(([title, items], sectionIdx) => (
                  <section
                    key={title}
                    ref={(el) => {
                      sectionRefs.current[title] = el;
                    }}
                    aria-labelledby={`menu-${title}`}
                  >
                    <div className="mb-5 flex items-baseline gap-2.5">
                      <h2
                        id={`menu-${title}`}
                        className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] text-[#222222]"
                      >
                        {title}
                      </h2>
                      <span className="text-[13.5px] font-medium text-[#8C8C8C] tabular-nums">
                        {items.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-x-3.5 sm:gap-x-5 gap-y-7 sm:gap-y-9">
                      {items.map((item, idx) => {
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
                          <MenuDishCard
                            key={item._id}
                            item={item.shop ? item : { ...item, shop }}
                            eager={sectionIdx === 0 && idx < 6}
                            cartQuantity={cartQtyById.get(item._id) || 0}
                            onAdd={handleAddDish}
                            onIncrement={handleIncrementDish}
                            onDecrement={handleDecrementDish}
                            disabled={addDisabled}
                            disabledLabel={disabledLabel}
                          />
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>

          {/* RHS Sticky Literal Serving Tray — aligned cleanly beneath the sticky command bar */}
          <aside className="hidden lg:block sticky top-[136px] self-start pt-5 sm:pt-6">
            <TrayArtwork
              items={cart.items}
              menuById={menuById}
              shop={shop}
              orderType={orderType}
              prepTime={prepTime}
              cartTotal={cartTotal}
              isDifferentShop={isDifferentShop}
              onIncrement={handleIncrementDish}
              onDecrement={handleDecrementDish}
              onClear={clearCart}
            />
          </aside>
        </div>

        {/* Mobile floating tray pill */}
        {cartItemCount > 0 && (
          <div className="lg:hidden fixed bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-4 z-40 bg-[#222222] text-white rounded-full pl-3 pr-2 py-2 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.42)] flex items-center justify-between gap-3 animate-sheet-up">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex -space-x-2 shrink-0 pl-0.5">
                {cart.items.slice(0, 3).map((item) => {
                  const m = menuById.get(item.menuItemId);
                  const vis = getDishVisual(
                    m ? (m.shop ? m : { ...m, shop }) : { _id: item.menuItemId, name: item.name, shop },
                    160
                  );
                  return (
                    <img
                      key={item.menuItemId}
                      src={vis.src}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = vis.fallback;
                      }}
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-[#222222] bg-[#3A3A3A]"
                    />
                  );
                })}
              </div>
              <div className="leading-tight min-w-0">
                <p className="text-[15.5px] font-bold tabular-nums">₹{cartTotal}</p>
                <p className="text-[12px] text-white/65 tabular-nums truncate">
                  {cartItemCount} {cartItemCount === 1 ? 'item' : 'items'}
                </p>
              </div>
            </div>

            <Link
              to="/student/cart"
              className="shrink-0 inline-flex items-center gap-1 h-10 px-4 rounded-full bg-[#E23744] hover:bg-[#C81E2E] text-[14px] font-semibold transition-colors"
            >
              Checkout
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopDetails;
