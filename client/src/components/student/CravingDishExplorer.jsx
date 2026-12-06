import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { matchDishToCraving } from '../../utils/dishesCache';
import { lockScroll } from '../../utils/scrollLock';
import PillMenu from '../common/PillMenu';
import CravingDishCard from './CravingDishCard';
import DishQuickViewModal from './DishQuickViewModal';

const DEFAULT_DISH_FILTERS = {
  sort: 'recommended',
  shopId: 'ALL',
  priceBand: 'all', // 'all' | 'under100' | '100to150' | 'over150'
  maxPrep: 0,
  openOnly: false,
  vegOnly: false,
};

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price_asc', label: 'Price: Low to high' },
  { value: 'price_desc', label: 'Price: High to low' },
  { value: 'fastest', label: 'Fastest ready' },
  { value: 'rating', label: 'Top rated' },
];

const PRICE_OPTIONS = [
  { value: 'all', label: 'Any price' },
  { value: 'under100', label: 'Under ₹100' },
  { value: '100to150', label: '₹100 – ₹150' },
  { value: 'over150', label: '₹150+' },
];

const PREP_OPTIONS = [
  { value: 0, label: 'Any time' },
  { value: 10, label: 'Under 10 min' },
  { value: 15, label: 'Under 15 min' },
];

const CRAVING_PLACEHOLDERS = {
  'north-indian': 'Filter North Indian (e.g. thali, chaap, paneer, prantha, roll)',
  'south-indian': 'Filter South Indian (e.g. masala dosa, idli, uttapam, vada)',
  'veg-biryani': 'Filter veg biryani & pulao (e.g. paneer, dum, raita)',
  chinese: 'Filter Chinese (e.g. momos, noodles, maggi, manchurian)',
  pizza: 'Filter pizzas (e.g. margherita, paneer, cheese burst)',
  burger: 'Filter burgers (e.g. cheese, paneer, schezwan)',
  'tea-coffee': 'Filter tea & coffee (e.g. kulhad chai, cold coffee, latte)',
  'chaat-snacks': 'Filter chaat & snacks (e.g. golgappe, samosa, fries, pasta)',
  'shakes-juices': 'Filter shakes & juices (e.g. mango, oreo, mojito, lassi)',
  desserts: 'Filter desserts (e.g. waffle, kulfi, sundae, falooda)',
  sandwiches: 'Filter sandwiches & bowls (e.g. grilled, paneer, sub, salad)',
};

const shortCourtTag = (courtName = '') => {
  const lower = String(courtName).toLowerCase();
  if (lower.includes('apartment')) return 'Apt';
  if (lower.includes('campus')) return 'Campus';
  return courtName.split(' ')[0] || '';
};

const DISH_GRID =
  'grid grid-cols-1 min-[560px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 lg:gap-x-6 gap-y-9 sm:gap-y-10';

// Badge count on the Filters trigger (excludes Sort, which has its own visible PillMenu).
const countSheetFilters = (f) =>
  Number(f.shopId !== 'ALL') +
  Number(f.priceBand !== 'all') +
  Number(f.maxPrep > 0) +
  Number(f.openOnly) +
  Number(f.vegOnly);

const countAllFilters = (f) =>
  countSheetFilters(f) + Number(f.sort !== DEFAULT_DISH_FILTERS.sort);

const matchesPriceBand = (price, band) => {
  if (band === 'under100') return price < 100;
  if (band === '100to150') return price >= 100 && price <= 150;
  if (band === 'over150') return price > 150;
  return true;
};

const filterAndSortDishes = (dishes, { refineQuery, filters, cravingQuery = '' }) => {
  const q = refineQuery.trim().toLowerCase();

  const filtered = dishes.filter((d) => {
    if (filters.shopId !== 'ALL' && d.shop?._id !== filters.shopId) return false;
    if (filters.openOnly && !d.isOrderable) return false;
    if (filters.vegOnly && d.isVeg === false) return false;
    if (filters.maxPrep > 0 && (d.shop?.prepTime || 10) > filters.maxPrep) return false;
    if (!matchesPriceBand(d.price, filters.priceBand)) return false;
    if (!q) return true;
    const hay = `${d.name || ''} ${d.category || ''} ${d.description || ''} ${d.shop?.name || ''} ${d.shop?.courtName || ''}`.toLowerCase();
    return hay.includes(q);
  });

  return filtered.sort((a, b) => {
    if (filters.sort === 'price_asc') {
      const diff = a.price - b.price;
      return diff !== 0 ? diff : Number(b.isOrderable) - Number(a.isOrderable);
    }
    if (filters.sort === 'price_desc') {
      const diff = b.price - a.price;
      return diff !== 0 ? diff : Number(b.isOrderable) - Number(a.isOrderable);
    }
    if (filters.sort === 'fastest') {
      const openDiff = Number(b.shop?.isOpen !== false) - Number(a.shop?.isOpen !== false);
      if (openDiff !== 0) return openDiff;
      const prepDiff = (a.shop?.prepTime || 10) - (b.shop?.prepTime || 10);
      return prepDiff !== 0 ? prepDiff : a.price - b.price;
    }
    if (filters.sort === 'rating') {
      const openDiff = Number(b.shop?.isOpen !== false) - Number(a.shop?.isOpen !== false);
      if (openDiff !== 0) return openDiff;
      const ratingDiff = parseFloat(b.shop?.rating || 0) - parseFloat(a.shop?.rating || 0);
      return ratingDiff !== 0 ? ratingDiff : a.price - b.price;
    }
    // Recommended: orderable & open first, biryani before pulao in Veg Biryani, then price order
    const orderDiff = Number(b.isOrderable) - Number(a.isOrderable);
    if (orderDiff !== 0) return orderDiff;
    const openDiff = Number(b.shop?.isOpen !== false) - Number(a.shop?.isOpen !== false);
    if (openDiff !== 0) return openDiff;
    if (cravingQuery === 'veg-biryani') {
      const biryaniDiff = Number(/\bbiryanis?\b/i.test(b.name || '')) - Number(/\bbiryanis?\b/i.test(a.name || ''));
      if (biryaniDiff !== 0) return biryaniDiff;
    }
    return a.price - b.price;
  });
};

/* ───────────────────────── Filter Sheet Primitives ───────────────────────── */

const FilterChip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full text-[14px] font-medium whitespace-nowrap border transition-colors focus-ring ${
      active
        ? 'bg-[#222222] border-[#222222] text-white'
        : 'bg-white border-[#DDDDDD] text-[#222222] hover:border-[#222222]'
    }`}
  >
    {children}
  </button>
);

const ToggleSwitch = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative shrink-0 w-12 h-8 rounded-full transition-colors focus-ring ${
      checked ? 'bg-[#222222]' : 'bg-[#DDDDDD]'
    }`}
  >
    <span
      className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform duration-200 ease-airy ${
        checked ? 'translate-x-4' : ''
      }`}
    />
  </button>
);

const DishFilterSheet = ({ initial, kitchens, totalCount, isPureVegSection = false, countFor, onApply, onClose }) => {
  const [draft, setDraft] = useState(initial);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const resultCount = countFor(draft);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    const unlock = lockScroll();
    document.addEventListener('keydown', onKey);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-filters-title"
    >
      <button
        type="button"
        aria-label="Close filters"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 animate-fade-in cursor-default"
      />

      <div className="relative w-full sm:max-w-[560px] max-h-[90dvh] flex flex-col bg-white rounded-t-[28px] sm:rounded-[28px] shadow-float animate-sheet-up">
        <header className="relative flex items-center justify-center h-16 border-b border-[#EBEBEB] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute left-3 w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#F3F3F3] transition-colors focus-ring"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2.2} />
          </button>
          <h2 id="dish-filters-title" className="text-[16px] font-semibold">
            Filters
          </h2>
        </header>

        <div className="overflow-y-auto overscroll-contain px-6">
          {kitchens.length > 1 && (
            <section className="py-6 border-b border-[#EBEBEB]">
              <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">
                Kitchen
              </h3>
              <div className="flex flex-wrap gap-2">
                <FilterChip
                  active={draft.shopId === 'ALL'}
                  onClick={() => set({ shopId: 'ALL' })}
                >
                  <span>All kitchens</span>
                  <span
                    className={`text-[12.5px] tabular-nums ${
                      draft.shopId === 'ALL' ? 'text-white/70' : 'text-[#8C8C8C]'
                    }`}
                  >
                    {totalCount}
                  </span>
                </FilterChip>
                {kitchens.map((k) => {
                  const active = draft.shopId === k.id;
                  return (
                    <FilterChip
                      key={k.id}
                      active={active}
                      onClick={() => set({ shopId: active ? 'ALL' : k.id })}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          k.isOpen
                            ? active
                              ? 'bg-[#4ADE80]'
                              : 'bg-[#16A34A]'
                            : active
                            ? 'bg-white/40'
                            : 'bg-[#C4BEB6]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{k.displayLabel}</span>
                      <span
                        className={`text-[12.5px] tabular-nums ${
                          active ? 'text-white/70' : 'text-[#8C8C8C]'
                        }`}
                      >
                        {k.count}
                      </span>
                    </FilterChip>
                  );
                })}
              </div>
            </section>
          )}

          <section className="py-6 border-b border-[#EBEBEB]">
            <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">Price</h3>
            <div className="flex flex-wrap gap-2">
              {PRICE_OPTIONS.map((o) => (
                <FilterChip
                  key={o.value}
                  active={draft.priceBand === o.value}
                  onClick={() => set({ priceBand: o.value })}
                >
                  {o.label}
                </FilterChip>
              ))}
            </div>
          </section>

          <section className="py-6 border-b border-[#EBEBEB]">
            <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">Ready in</h3>
            <div className="flex flex-wrap gap-2">
              {PREP_OPTIONS.map((o) => (
                <FilterChip key={o.value} active={draft.maxPrep === o.value} onClick={() => set({ maxPrep: o.value })}>
                  {o.label}
                </FilterChip>
              ))}
            </div>
          </section>

          <section className="py-6 border-b border-[#EBEBEB]">
            <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">Sort by</h3>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((o) => (
                <FilterChip key={o.value} active={draft.sort === o.value} onClick={() => set({ sort: o.value })}>
                  {o.label}
                </FilterChip>
              ))}
            </div>
          </section>

          <section className="py-6 space-y-5">
            <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222]">Preferences</h3>
            <div className="flex items-center justify-between gap-6">
              <div>
                <p className="text-[15px] text-[#222222]">Ready to order now</p>
                <p className="text-[14px] text-[#6A6A6A]">Only show dishes from open kitchens</p>
              </div>
              <ToggleSwitch
                checked={draft.openOnly}
                onChange={(v) => set({ openOnly: v })}
                label="Ready to order now"
              />
            </div>

            {!isPureVegSection && (
              <div className="flex items-center justify-between gap-6">
                <div>
                  <p className="text-[15px] text-[#222222]">Pure vegetarian</p>
                  <p className="text-[14px] text-[#6A6A6A]">Hide non-vegetarian dishes</p>
                </div>
                <ToggleSwitch
                  checked={draft.vegOnly}
                  onChange={(v) => set({ vegOnly: v })}
                  label="Pure vegetarian"
                />
              </div>
            )}
          </section>
        </div>

        <footer className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-4 safe-pb border-t border-[#EBEBEB] shrink-0">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_DISH_FILTERS)}
            disabled={countAllFilters(draft) === 0}
            className="h-10 px-4 -ml-4 rounded-full text-[15px] font-semibold text-[#222222] hover:bg-[#F7F7F7] transition-colors focus-ring disabled:text-[#B0B0B0] disabled:hover:bg-transparent"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={() => onApply(draft)}
            className="h-12 px-6 rounded-xl bg-[#222222] hover:bg-black text-white text-[15px] font-semibold tabular-nums transition-colors focus-ring"
          >
            {resultCount === 0 ? 'No dishes match' : `Show ${resultCount} dish${resultCount !== 1 ? 'es' : ''}`}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
};

/* ───────────────────────── Main Dish Explorer ───────────────────────── */

const CravingDishExplorer = ({
  craving,
  allDishes,
  loading,
  shops = [],
  onBackToKitchens,
}) => {
  const { cart, addToCart, updateQuantity, removeFromCart, cartTotal, cartCount } = useCart();

  const [refineQuery, setRefineQuery] = useState('');
  const [filters, setFilters] = useState(DEFAULT_DISH_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [inspectedDish, setInspectedDish] = useState(null);

  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const closeQuickView = useCallback(() => setInspectedDish(null), []);

  // All dishes across campus that belong to this craving (e.g. all Dosa dishes)
  const cravingDishes = useMemo(() => {
    if (!Array.isArray(allDishes)) return [];
    return allDishes.filter((d) => matchDishToCraving(d, craving.query));
  }, [allDishes, craving.query]);

  // Distinct kitchens that serve this craving (sorted open-first, then by dish count)
  const kitchensForCraving = useMemo(() => {
    const map = new Map();
    for (const d of cravingDishes) {
      const sid = d.shop?._id;
      if (!sid) continue;
      const existing = map.get(sid);
      if (existing) {
        existing.count += 1;
        if (d.isOrderable) existing.orderableCount += 1;
      } else {
        map.set(sid, {
          id: sid,
          name: String(d.shop.name || '').trim(),
          courtName: d.shop.courtName || '',
          isOpen: d.shop.isOpen !== false,
          prepTime: d.shop.prepTime || 10,
          count: 1,
          orderableCount: d.isOrderable ? 1 : 0,
        });
      }
    }
    const items = Array.from(map.values()).sort((a, b) => {
      const openDiff = Number(b.isOpen) - Number(a.isOpen);
      if (openDiff !== 0) return openDiff;
      return b.count - a.count;
    });

    const nameCounts = items.reduce((acc, k) => {
      const key = k.name.toLowerCase();
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const prelim = items.map((k) => {
      const key = k.name.toLowerCase();
      const branch = nameCounts[key] > 1 ? shortCourtTag(k.courtName) : '';
      return {
        ...k,
        displayLabel: branch ? `${k.name} · ${branch}` : k.name,
      };
    });

    // Guard against two branches sharing both name and short court label
    const labelSeen = new Map();
    return prelim.map((k) => {
      const seen = (labelSeen.get(k.displayLabel) || 0) + 1;
      labelSeen.set(k.displayLabel, seen);
      return seen > 1 ? { ...k, displayLabel: `${k.displayLabel} (${seen})` } : k;
    });
  }, [cravingDishes]);

  const shopLabelById = useMemo(() => {
    const map = new Map();
    for (const k of kitchensForCraving) {
      map.set(k.id, k.displayLabel);
    }
    return map;
  }, [kitchensForCraving]);

  const stats = useMemo(() => {
    let orderable = 0;
    for (const d of cravingDishes) {
      if (d.isOrderable) orderable += 1;
    }
    return {
      total: cravingDishes.length,
      orderable,
    };
  }, [cravingDishes]);

  const visibleDishes = useMemo(
    () => filterAndSortDishes(cravingDishes, { refineQuery, filters, cravingQuery: craving.query }),
    [cravingDishes, refineQuery, filters, craving.query]
  );

  // Split into ready-to-order vs closed-preview sections ONLY in default recommended sort
  // when both groups are present so ready dishes shine at the top.
  const shouldSplitOpenClosed = useMemo(() => {
    if (filters.sort !== 'recommended' || filters.openOnly) return false;
    const openCount = visibleDishes.filter((d) => d.isOrderable).length;
    return openCount > 0 && openCount < visibleDishes.length;
  }, [visibleDishes, filters.sort, filters.openOnly]);

  const openDishes = useMemo(
    () => (shouldSplitOpenClosed ? visibleDishes.filter((d) => d.isOrderable) : visibleDishes),
    [shouldSplitOpenClosed, visibleDishes]
  );
  const closedDishes = useMemo(
    () => (shouldSplitOpenClosed ? visibleDishes.filter((d) => !d.isOrderable) : []),
    [shouldSplitOpenClosed, visibleDishes]
  );

  const activeSheetCount = countSheetFilters(filters);
  const anySubFilterActive = countAllFilters(filters) > 0 || refineQuery.trim() !== '';

  const resetDishFilters = () => {
    setRefineQuery('');
    setFilters(DEFAULT_DISH_FILTERS);
  };

  // Cart handlers
  const getItemCartQty = (menuItemId) => {
    const found = cart.items.find((i) => i.menuItemId === menuItemId);
    return found ? found.quantity : 0;
  };

  const handleAddDish = (dish) => {
    if (!dish?.isOrderable || !dish?.shop?._id) return;
    addToCart(dish, dish.shop._id);
  };

  const handleIncrementDish = (dish) => {
    const qty = getItemCartQty(dish._id);
    if (qty === 0) handleAddDish(dish);
    else updateQuantity(dish._id, 1);
  };

  const handleDecrementDish = (dish) => {
    const qty = getItemCartQty(dish._id);
    if (qty <= 1) removeFromCart(dish._id);
    else updateQuantity(dish._id, -1);
  };

  const cartShopName = useMemo(() => {
    if (!cart.shopId) return '';
    const fromShops = shops.find((s) => String(s._id || s.id) === String(cart.shopId));
    if (fromShops?.name) return fromShops.name;
    const fromDishes = (allDishes || []).find((d) => String(d.shop?._id) === String(cart.shopId));
    return fromDishes?.shop?.name || '';
  }, [cart.shopId, shops, allDishes]);

  return (
    <div className="animate-fade-in">
      {/* Header & Controls — stacked cleanly on mobile, one row on desktop */}
      <div className="container-wide pt-6 sm:pt-12 pb-5 sm:pb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={onBackToKitchens}
              aria-label="Back to all kitchens"
              title="Back to all kitchens"
              className="group shrink-0 w-11 h-11 sm:w-10 sm:h-10 rounded-full border border-[#E6E6E6] bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.04)] hover:border-[#222222]/25 hover:bg-[#FAFAFA] hover:shadow-[0_4px_14px_rgba(0,0,0,0.09)] active:scale-[0.94] active:bg-[#F4F4F4] active:shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center transition-all duration-200 ease-out focus-ring"
            >
              <ArrowLeft
                className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] transition-transform duration-200 ease-out group-hover:-translate-x-0.5"
                strokeWidth={2.2}
              />
            </button>
            <h1 className="text-[24px] sm:text-[34px] font-bold tracking-[-0.035em] leading-[1.1] text-[#222222] truncate">
              {craving.label} across campus
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-2 w-full lg:w-auto">
            <label className="relative w-full sm:flex-1 min-w-0 lg:flex-none lg:w-[280px]">
              <span className="sr-only">Filter {craving.label} dishes</span>
              <Search
                className="w-4 h-4 text-[#6A6A6A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2.2}
              />
              <input
                type="search"
                data-page-search
                className="w-full h-11 sm:h-10 pl-11 pr-11 bg-[#F7F7F7] hover:bg-[#F2F2F2] focus:bg-white border border-transparent focus:border-[#222222] rounded-full text-[16px] sm:text-[14px] text-[#222222] placeholder-[#8C8C8C] focus:outline-none transition-colors [&::-webkit-search-cancel-button]:hidden"
                placeholder={
                  CRAVING_PLACEHOLDERS[craving.query] ||
                  `Filter ${craving.label.toLowerCase()} dishes...`
                }
                value={refineQuery}
                onChange={(e) => setRefineQuery(e.target.value)}
              />
              {refineQuery && (
                <button
                  type="button"
                  onClick={() => setRefineQuery('')}
                  aria-label="Clear dish filter"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full hover:bg-[#EBEBEB] flex items-center justify-center text-[#6A6A6A]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </label>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <PillMenu
                label="Sort dishes"
                align="responsive"
                className="flex-1 sm:flex-none"
                value={filters.sort}
                options={SORT_OPTIONS}
                onChange={(val) => setFilters((f) => ({ ...f, sort: val }))}
              />

              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label={activeSheetCount > 0 ? `Filters, ${activeSheetCount} active` : 'Filters'}
                className={`relative shrink-0 inline-flex items-center gap-2 h-11 sm:h-10 px-4 rounded-full border text-[14px] font-medium transition-colors focus-ring ${
                  activeSheetCount > 0
                    ? 'border-[#222222] bg-[#F7F7F7] text-[#222222]'
                    : 'border-[#DDDDDD] bg-white text-[#222222] hover:border-[#222222]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" strokeWidth={2.2} />
                <span>Filters</span>
                {activeSheetCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1 rounded-full bg-[#222222] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {activeSheetCount}
                  </span>
                )}
              </button>

              {anySubFilterActive && (
                <button
                  type="button"
                  onClick={resetDishFilters}
                  className="inline-flex shrink-0 items-center h-11 sm:h-10 px-3.5 rounded-full text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7] transition-colors focus-ring"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dish Content Area */}
      <div className="container-wide pt-1">
        {loading ? (
          <div className={DISH_GRID} aria-busy="true" aria-label={`Loading ${craving.label} dishes`}>
            {Array.from({ length: 8 }, (_, n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[4/3] rounded-[18px] bg-[#F2F2F2]" />
                <div className="pt-3 px-0.5">
                  <div className="h-4 w-3/4 rounded bg-[#F2F2F2]" />
                  <div className="mt-2 h-3.5 w-1/2 rounded bg-[#F2F2F2]" />
                  <div className="mt-2.5 h-3.5 w-1/3 rounded bg-[#F2F2F2]" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleDishes.length === 0 ? (
          <div className="py-20 text-center max-w-md mx-auto">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#F8F7F4] border border-[#EFECE8] flex items-center justify-center">
              <UtensilsCrossed className="w-6 h-6 text-[#8C8580]" strokeWidth={1.8} />
            </div>
            <p className="mt-4 text-[19px] font-semibold text-[#222222]">
              {stats.total === 0
                ? `No ${craving.label.toLowerCase()} dishes found`
                : `No ${craving.label.toLowerCase()} dishes match your filters`}
            </p>
            <p className="mt-1.5 text-[14.5px] text-[#6A6A6A]">
              {stats.total === 0
                ? 'Try picking another craving above or explore all campus kitchens.'
                : 'Try clearing a filter or broadening your search.'}
            </p>
            <div className="mt-6 flex items-center justify-center gap-2.5">
              {anySubFilterActive && (
                <button type="button" onClick={resetDishFilters} className="btn-secondary text-[14px]">
                  Clear filters
                </button>
              )}
              <button type="button" onClick={onBackToKitchens} className="btn-primary text-[14px]">
                Explore all kitchens
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Gentle note if all matching kitchens are currently closed */}
            {stats.orderable === 0 && (
              <div className="mb-6 flex items-center gap-3 rounded-2xl bg-[#F8F7F4] border border-[#EFECE8] px-4 py-3 text-[13.5px] text-[#5C554F]">
                <Clock className="w-4 h-4 text-[#8C8580] shrink-0" strokeWidth={2.1} />
                <span>
                  Kitchens serving <strong className="font-semibold text-[#222222]">{craving.label}</strong> are
                  currently closed — browse every dish and price below to plan your next pickup.
                </span>
              </div>
            )}

            {/* Primary Dish Grid */}
            <div className={DISH_GRID}>
              {openDishes.map((dish, idx) => (
                <CravingDishCard
                  key={dish.uid}
                  dish={dish}
                  shopLabel={shopLabelById.get(dish.shop?._id)}
                  cartQuantity={getItemCartQty(dish._id)}
                  onAdd={handleAddDish}
                  onIncrement={handleIncrementDish}
                  onDecrement={handleDecrementDish}
                  onInspect={setInspectedDish}
                  eager={idx < 8}
                />
              ))}
            </div>

            {/* Closed kitchens dishes section (shown cleanly below open dishes in recommended sort) */}
            {closedDishes.length > 0 && (
              <section className="mt-14 sm:mt-16" aria-labelledby="closed-dishes-heading">
                <div className="mb-6 flex items-center gap-4">
                  <h2
                    id="closed-dishes-heading"
                    className="text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] text-[#4A443F]"
                  >
                    Currently closed
                  </h2>
                  <span className="flex-1 h-px bg-[#EFECE8]" aria-hidden="true" />
                </div>

                <div className={DISH_GRID}>
                  {closedDishes.map((dish) => (
                    <CravingDishCard
                      key={dish.uid}
                      dish={dish}
                      shopLabel={shopLabelById.get(dish.shop?._id)}
                      cartQuantity={getItemCartQty(dish._id)}
                      onAdd={handleAddDish}
                      onIncrement={handleIncrementDish}
                      onDecrement={handleDecrementDish}
                      onInspect={setInspectedDish}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Floating Pre-order Tray Bar (mobile/tablet only — desktop shows tray in navbar) */}
      {cartCount > 0 && (
        <div className="lg:hidden fixed bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-0 z-40 pointer-events-none flex justify-center px-4">
          <div className="pointer-events-auto w-full max-w-[440px] sm:w-auto sm:min-w-[400px] bg-[#1F1B18] text-white rounded-full pl-4 sm:pl-5 pr-2 py-2 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.45)] flex items-center justify-between gap-3 sm:gap-4 animate-sheet-up">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 text-white" strokeWidth={2} />
              </span>
              <div className="leading-tight min-w-0">
                <p className="font-bold text-[15.5px] tabular-nums">
                  {cartCount} item{cartCount !== 1 ? 's' : ''} · ₹{cartTotal}
                </p>
                {cartShopName && (
                  <p className="text-[12px] text-white/65 truncate">{cartShopName}</p>
                )}
              </div>
            </div>
            <Link
              to="/student/cart"
              className="shrink-0 inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#E23744] hover:bg-[#C81E2E] text-[14px] font-semibold transition-colors focus-ring"
            >
              View tray
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Dish Filter Sheet */}
      {sheetOpen && (
        <DishFilterSheet
          initial={filters}
          kitchens={kitchensForCraving}
          totalCount={stats.total}
          isPureVegSection={Boolean(craving.vegOnly)}
          countFor={(draft) =>
            filterAndSortDishes(cravingDishes, {
              refineQuery,
              filters: draft,
              cravingQuery: craving.query,
            }).length
          }
          onApply={(next) => {
            setFilters(next);
            setSheetOpen(false);
          }}
          onClose={closeSheet}
        />
      )}

      {/* Dish Quick-View Modal */}
      <DishQuickViewModal
        dish={inspectedDish}
        cravingQuery={craving.query}
        cartQuantity={inspectedDish ? getItemCartQty(inspectedDish._id) : 0}
        onAdd={handleAddDish}
        onIncrement={handleIncrementDish}
        onDecrement={handleDecrementDish}
        onClose={closeQuickView}
      />
    </div>
  );
};

export default CravingDishExplorer;
