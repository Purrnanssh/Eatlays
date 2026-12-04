import { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Search, Package, ArrowRight, X, SlidersHorizontal } from 'lucide-react';
import CanteenCard from '../../components/common/CanteenCard';
import PillMenu from '../../components/common/PillMenu';
import { MinuteManIcon } from '../../components/brand/ServiceIcons';
import { getOutletHighlights } from '../../utils/foodVisuals';
import { fetchShops, getCachedShops } from '../../utils/shopsCache';
import { fetchAllDishes, getCachedDishes } from '../../utils/dishesCache';
import minutemanSnacksImg from '../../assets/minuteman-snacks.jpg';
import { lockScroll } from '../../utils/scrollLock';
import CravingRail, { findCraving } from '../../components/student/CravingRail';
import CravingDishExplorer from '../../components/student/CravingDishExplorer';

const DEFAULT_SHOPS = [
  {
    _id: 'nescafe-campus',
    name: 'NesCafe',
    foodCourtId: { name: 'Campus Café' },
    description: 'Hot & cold coffees, grilled sandwiches, fresh pastas, loaded fries, and krushers.',
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 10,
    rating: '4.9',
    isOpen: true,
  },
  {
    _id: 'kitchen-ette-campus',
    name: 'Kitchen Ette',
    foodCourtId: { name: 'Campus Café' },
    description: 'Homestyle North Indian thalis, stuffed tawa paranthas, and rich gravies.',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 12,
    rating: '4.8',
    isOpen: true,
  },
  {
    _id: 'soya-chaap-apt',
    name: 'Soya Chaap Amritsari Kulcha',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Tandoori malai chaap, Amritsari chur chur kulchas, spicy rolls, and rich gravies.',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 15,
    rating: '4.9',
    isOpen: true,
  },
  {
    _id: 'south-city-apt',
    name: 'South City Café',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Traditional South Indian dosas, ghee podi idlis, crispy vadas, and filter coffee.',
    image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 8,
    rating: '4.8',
    isOpen: true,
  },
  {
    _id: 'basant-icecream-apt',
    name: 'Basant Ice Cream',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Ice creams, thick sundaes, royal kulfis, and rabri falooda.',
    image: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 5,
    rating: '4.9',
    isOpen: true,
  },
  {
    _id: 'protein-house-campus',
    name: 'Protein House',
    foodCourtId: { name: 'Campus Café' },
    description: 'High-protein meals, tofu subs, hearty salads, and clean shakes.',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 10,
    rating: '4.7',
    isOpen: true,
  },
  {
    _id: 'nand-juice-campus',
    name: 'Nand Juice',
    foodCourtId: { name: 'Campus Café' },
    description: 'Cold-pressed seasonal juices, fruit platters, and thick milkshakes.',
    image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 6,
    rating: '4.8',
    isOpen: true,
  },
  {
    _id: 'chai-sutta-campus',
    name: 'Chai Sutta Bar',
    foodCourtId: { name: 'Campus Café' },
    description: 'Kulhad chai varieties, toasted bun maska, and crispy campus snacks.',
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=85&w=1000',
    estimatedPreparationTime: 5,
    rating: '4.8',
    isOpen: true,
  },
].map((shop) => ({ ...shop, isShowcaseOnly: true, isOrderable: false }));

/* ───────────────────────────── Filtering ───────────────────────────── */

const DEFAULT_FILTERS = { sort: 'recommended', openOnly: false, maxPrep: 0 };

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'rating', label: 'Top rated' },
  { value: 'fastest', label: 'Fastest' },
];

const PREP_OPTIONS = [
  { value: 0, label: 'Any time' },
  { value: 10, label: 'Under 10 min' },
  { value: 15, label: 'Under 15 min' },
];

const courtOf = (shop) => shop.foodCourtId?.name || 'Campus Café';
const prepOf = (shop) => Number(shop.estimatedPreparationTime) || 10;
const ratingOf = (shop) =>
  parseFloat(shop.rating || getOutletHighlights(shop.name, shop.description).rating) || 0;

const countActive = (f) =>
  Number(f.sort !== DEFAULT_FILTERS.sort) + Number(f.openOnly) + Number(f.maxPrep > 0);

const applyFilters = (shops, { query, court, filters }) => {
  const q = query.trim().toLowerCase();
  const list = shops.filter((shop) => {
    if (court !== 'All' && courtOf(shop) !== court) return false;
    if (filters.openOnly && shop.isOpen === false) return false;
    if (filters.maxPrep && prepOf(shop) > filters.maxPrep) return false;
    if (!q) return true;
    const tags = getOutletHighlights(shop.name, shop.description).tags;
    return (
      shop.name.toLowerCase().includes(q) ||
      shop.description?.toLowerCase().includes(q) ||
      courtOf(shop).toLowerCase().includes(q) ||
      tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  return list.sort((a, b) => {
    const openDiff = Number(b.isOpen !== false) - Number(a.isOpen !== false);
    if (openDiff !== 0) return openDiff;
    if (filters.sort === 'rating') return ratingOf(b) - ratingOf(a);
    if (filters.sort === 'fastest') return prepOf(a) - prepOf(b);
    return Number(b.isOrderable !== false) - Number(a.isOrderable !== false);
  });
};

/* ───────────────────────────── Small pieces ───────────────────────────── */

const Chip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`shrink-0 h-10 px-4 rounded-full text-[14px] font-medium whitespace-nowrap border transition-colors focus-ring ${
      active
        ? 'bg-[#222222] border-[#222222] text-white'
        : 'bg-white border-[#DDDDDD] text-[#222222] hover:border-[#222222]'
    }`}
  >
    {children}
  </button>
);

const Toggle = ({ checked, onChange, label }) => (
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

const SheetSection = ({ title, children }) => (
  <section className="py-6 border-b border-[#EBEBEB] last:border-b-0">
    <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">{title}</h3>
    {children}
  </section>
);

/** Airbnb-style filter sheet: bottom sheet on phones, centered dialog on larger screens. */
const FilterSheet = ({ initial, countFor, onApply, onClose }) => {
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
    <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="filters-title">
      <button type="button" aria-label="Close filters" onClick={onClose} className="absolute inset-0 bg-black/40 animate-fade-in cursor-default" />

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
          <h2 id="filters-title" className="text-[16px] font-semibold">Filters</h2>
        </header>

        <div className="overflow-y-auto overscroll-contain px-5 sm:px-6">
          <SheetSection title="Sort by">
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((o) => (
                <Chip key={o.value} active={draft.sort === o.value} onClick={() => set({ sort: o.value })}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </SheetSection>

          <SheetSection title="Ready in">
            <div className="flex flex-wrap gap-2">
              {PREP_OPTIONS.map((o) => (
                <Chip key={o.value} active={draft.maxPrep === o.value} onClick={() => set({ maxPrep: o.value })}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </SheetSection>

          <SheetSection title="Availability">
            <div className="flex items-center justify-between gap-6">
              <div>
                <p className="text-[15px] text-[#222222]">Open now</p>
                <p className="text-[14px] text-[#6A6A6A]">Only kitchens taking orders right now</p>
              </div>
              <Toggle checked={draft.openOnly} onChange={(v) => set({ openOnly: v })} label="Open now" />
            </div>
          </SheetSection>
        </div>

        <footer className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-4 safe-pb border-t border-[#EBEBEB] shrink-0">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_FILTERS)}
            disabled={countActive(draft) === 0}
            className="h-11 px-4 -ml-4 rounded-full text-[15px] font-semibold text-[#222222] hover:bg-[#F7F7F7] transition-colors focus-ring disabled:text-[#B0B0B0] disabled:hover:bg-transparent"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={() => onApply(draft)}
            className="h-12 px-6 rounded-xl bg-[#222222] hover:bg-black text-white text-[15px] font-semibold tabular-nums transition-colors focus-ring"
          >
            {resultCount === 0 ? 'No kitchens match' : `Show ${resultCount} kitchen${resultCount !== 1 ? 's' : ''}`}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
};

/* ───────────────────────────── Page ───────────────────────────── */

const GRID =
  'grid grid-cols-1 min-[520px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 sm:gap-x-5 lg:gap-x-6 gap-y-9 sm:gap-y-11';

const ShopList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [shops, setShops] = useState(() => getCachedShops());
  const [allDishes, setAllDishes] = useState(() => getCachedDishes());
  const [dishesLoading, setDishesLoading] = useState(false);
  const [activeOrders, setActiveOrders] = useState([]);
  const [cravingKey, setCravingKey] = useState(() => {
    const c = searchParams.get('craving');
    if (c) return c;
    const qMatch = findCraving(searchParams.get('q'));
    return qMatch ? qMatch.query : '';
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    const q = searchParams.get('q') || '';
    return !searchParams.get('craving') && findCraving(q) ? '' : q;
  });
  const [court, setCourt] = useState(searchParams.get('court') || 'All');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  useEffect(() => {
    const cParam = searchParams.get('craving');
    const qParam = searchParams.get('q');
    const courtParam = searchParams.get('court');
    if (cParam !== null) {
      setCravingKey(cParam);
    } else if (qParam !== null) {
      const matched = findCraving(qParam);
      if (matched) {
        setCravingKey(matched.query);
        setSearchQuery('');
      } else {
        setCravingKey('');
        setSearchQuery(qParam);
      }
    } else {
      setCravingKey('');
    }
    if (courtParam !== null) setCourt(courtParam);
  }, [searchParams]);

  useEffect(() => {
    let isMounted = true;

    fetchShops().then((data) => {
      const resolved = data || DEFAULT_SHOPS;
      if (isMounted) setShops(resolved);
    });

    if (localStorage.getItem('eatlays_token')) {
      axios
        .get('/api/orders/my-orders')
        .then(({ data }) => {
          if (isMounted && Array.isArray(data)) {
            setActiveOrders(data.filter((o) => ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)));
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, []);

  const list = shops || [];
  const loading = shops === null;
  const activeCraving = useMemo(() => findCraving(cravingKey), [cravingKey]);

  // Load cross-kitchen dishes immediately when a craving is selected,
  // and warm the cache gently in the background once shops have loaded so tapping Dosa is instant.
  useEffect(() => {
    if (allDishes !== null || shops === null) return undefined;
    let cancelled = false;

    const loadDishes = () => {
      setDishesLoading(true);
      fetchAllDishes(shops)
        .then((data) => {
          if (!cancelled) setAllDishes(data || []);
        })
        .finally(() => {
          if (!cancelled) setDishesLoading(false);
        });
    };

    if (activeCraving) {
      loadDishes();
      return () => {
        cancelled = true;
      };
    }

    const timer = setTimeout(loadDishes, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeCraving, allDishes, shops]);

  const courts = useMemo(() => Array.from(new Set(list.map(courtOf))), [list]);

  const visible = useMemo(
    () => applyFilters(list, { query: searchQuery, court, filters }),
    [list, searchQuery, court, filters]
  );

  const activeFilterCount = countActive(filters);
  const anythingActive = activeFilterCount > 0 || court !== 'All' || searchQuery.trim() !== '';

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const selectCourt = (value) => {
    setCourt(value);
    updateParam('court', value === 'All' ? '' : value);
  };

  const clearSearch = () => {
    setSearchQuery('');
    updateParam('q', '');
  };

  const pickCraving = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      setCravingKey(value);
      next.set('craving', value);
      next.delete('q');
    } else {
      setCravingKey('');
      next.delete('craving');
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  const resetAll = () => {
    setCravingKey('');
    setSearchQuery('');
    setCourt('All');
    setFilters(DEFAULT_FILTERS);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="bg-white text-[#222222] pb-24 sm:pb-28">
      <CravingRail active={activeCraving?.query || ''} onSelect={pickCraving} />

      {activeCraving ? (
        <CravingDishExplorer
          key={activeCraving.query}
          craving={activeCraving}
          allDishes={allDishes}
          loading={allDishes === null || dishesLoading}
          shops={list}
          onBackToKitchens={() => pickCraving('')}
        />
      ) : (
        <>
      {/* Title, search and controls — stacked cleanly on mobile, one row on desktop */}
      <div className="container-wide pt-6 sm:pt-12 pb-5 sm:pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-5">
          <div className="min-w-0">
            <h1 className="text-[26px] sm:text-[36px] font-bold tracking-[-0.035em] leading-[1.1] text-[#222222]">
              Campus kitchens
            </h1>
            <p className="mt-1.5 sm:mt-2 text-[14.5px] sm:text-[15px] text-[#6A6A6A] truncate">
              Order ahead, skip the queue
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-2 w-full lg:w-auto">
            <label className="relative w-full sm:flex-1 min-w-0 lg:flex-none lg:w-[300px]">
              <span className="sr-only">Search kitchens or dishes</span>
              <Search className="w-4 h-4 text-[#6A6A6A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={2.4} />
              <input
                type="search"
                data-page-search
                className="w-full h-11 sm:h-10 pl-11 pr-11 bg-[#F7F7F7] hover:bg-[#F2F2F2] focus:bg-white border border-transparent focus:border-[#222222] rounded-full text-[16px] sm:text-[14px] text-[#222222] placeholder-[#8C8C8C] focus:outline-none transition-colors [&::-webkit-search-cancel-button]:hidden"
                placeholder="Search kitchens or dishes"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full hover:bg-[#EBEBEB] flex items-center justify-center text-[#6A6A6A]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </label>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <PillMenu
                label="Kitchen type"
                align="responsive"
                className="flex-1 sm:flex-none"
                value={court}
                options={[{ value: 'All', label: 'All kitchens' }, ...courts.map((c) => ({ value: c, label: c }))]}
                onChange={selectCourt}
              />
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Filters'}
                className={`relative shrink-0 inline-flex items-center gap-2 h-11 sm:h-10 px-4 rounded-full border text-[14px] font-medium transition-colors focus-ring ${
                  activeFilterCount > 0
                    ? 'border-[#222222] bg-[#F7F7F7] text-[#222222]'
                    : 'border-[#DDDDDD] bg-white text-[#222222] hover:border-[#222222]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" strokeWidth={2.2} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1 rounded-full bg-[#222222] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              {anythingActive && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex shrink-0 items-center h-11 sm:h-10 px-3.5 rounded-full text-[14px] font-medium text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7] transition-colors focus-ring"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {activeOrders.length > 0 && (
          <Link
            to={`/student/order/${activeOrders[0]._id}`}
            className="group mt-6 flex items-center gap-3.5 rounded-2xl border border-[#EBEBEB] hover:border-[#DDDDDD] hover:shadow-card px-4 py-3.5 transition-shadow focus-ring"
          >
            <span className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#E23744] flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-semibold text-[#222222] truncate">
                {activeOrders.length > 1 ? `${activeOrders.length} orders in progress` : 'Your order is in progress'}
              </span>
              <span className="block text-[14px] text-[#6A6A6A]">
                Pickup PIN <span className="tabular-nums font-semibold text-[#E23744]">{activeOrders[0].orderNumber?.slice(-4) || '----'}</span>
              </span>
            </span>
            <span className="hidden sm:inline text-[14px] font-semibold text-[#222222]">Track</span>
            <ArrowRight className="w-4 h-4 text-[#222222] transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      <div className="container-wide pt-2 sm:pt-3">
        {loading ? (
          <div className={GRID} aria-busy="true" aria-label="Loading kitchens">
            {Array.from({ length: 10 }, (_, n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[20/19] rounded-[20px] bg-[#F2F2F2]" />
                <div className="mt-3.5 h-4 w-2/3 rounded bg-[#F2F2F2]" />
                <div className="mt-2 h-3.5 w-1/2 rounded bg-[#F2F2F2]" />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="py-20 text-center max-w-sm mx-auto">
            <Search className="w-7 h-7 mx-auto text-[#B0B0B0]" strokeWidth={2} />
            <p className="mt-4 text-[18px] font-semibold text-[#222222]">No kitchens match</p>
            <p className="mt-1 text-[15px] text-[#6A6A6A]">Try another dish or remove a filter.</p>
            <button type="button" onClick={resetAll} className="btn-secondary mt-6 text-[14px]">
              Clear all filters
            </button>
          </div>
        ) : (
          <div className={GRID}>
            {visible.map((shop, idx) => (
              <CanteenCard key={shop._id || shop.id} shop={shop} eager={idx < 10} />
            ))}
          </div>
        )}

        {/* Minute Man cross-sell */}
        <Link
          to="/minuteman"
          className="group mt-16 sm:mt-24 grid grid-cols-1 md:grid-cols-12 rounded-[28px] overflow-hidden bg-[#F7F7F7] text-[#222222] transition-shadow duration-300 hover:shadow-card-hover focus-ring"
        >
          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="flex items-center gap-3">
              <MinuteManIcon size={44} />
              <p className="text-[14px] font-semibold text-[#222222]">Minute Man · delivered to your room</p>
            </div>
            <h3 className="mt-4 text-[24px] sm:text-[30px] font-bold tracking-[-0.03em] leading-[1.12] text-[#222222]">
              Midnight noodles, cold drinks or chips?
            </h3>
            <span className="mt-6 inline-flex self-start items-center gap-2 h-11 px-5 rounded-full bg-[#222222] group-hover:bg-black text-white text-[14px] font-semibold transition-colors">
              Shop Minute Man
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
          <div className="md:col-span-5 aspect-[16/10] md:aspect-auto overflow-hidden">
            <img
              src={minutemanSnacksImg}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
        </Link>
      </div>

      {sheetOpen && (
        <FilterSheet
          initial={filters}
          countFor={(draft) => applyFilters(list, { query: searchQuery, court, filters: draft }).length}
          onApply={(next) => {
            setFilters(next);
            setSheetOpen(false);
          }}
          onClose={closeSheet}
        />
      )}
        </>
      )}
    </div>
  );
};

export default ShopList;
