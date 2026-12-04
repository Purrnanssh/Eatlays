import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useMinuteManCart } from '../../context/MinuteManCartContext';
import { useSavedItems } from '../../hooks/useSavedItems';
import GroceryProductCard from '../../components/minuteman/GroceryProductCard';
import ProductDetailModal from '../../components/minuteman/ProductDetailModal';
import DestinationModal from '../../components/minuteman/DestinationModal';
import { lockScroll } from '../../utils/scrollLock';
import { resolveMinuteManCategoryImage } from '../../utils/minutemanCategoryImages';
import {
  FEATURED_AISLE_ORDER,
  PACKSHOT_FALLBACK,
  SUBCATEGORY_ORDER,
  formatRupeeClean,
  getCategoryTheme,
  getProductPricing,
  getSubcategoryIcon,
} from '../../utils/minutemanCatalogMeta';
import {
  fetchMinuteManCategories,
  fetchMinuteManDestination,
  fetchMinuteManProducts,
  getCachedMinuteManCategories,
  getCachedMinuteManDestination,
  getCachedMinuteManProducts,
  setCachedMinuteManDestination,
} from '../../utils/minutemanCache';
import {
  Search,
  MapPin,
  ShoppingBag,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Info,
  ArrowLeft,
  ArrowRight,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Recommended' },
  { value: 'discount_desc', label: 'Biggest savings' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

const QUICK_FILTERS = [
  { id: 'all', label: 'Everything' },
  { id: 'bestsellers', label: 'Bestsellers' },
  { id: 'deals', label: 'Top deals' },
  { id: 'under50', label: 'Under ₹50' },
  { id: 'saved', label: 'Saved' },
];

const DEFAULT_FILTERS = { sort: 'featured', show: 'all', subcategory: '' };
const countActive = (f) =>
  Number(f.sort !== DEFAULT_FILTERS.sort) +
  Number(f.show !== DEFAULT_FILTERS.show) +
  Number(Boolean(f.subcategory));

/** Pure product matcher shared by the grid and the filter sheet's live count. */
const matchProducts = (products, { categoryId, subcategory, show, query, savedIds }) => {
  const q = query.trim().toLowerCase();
  return products.filter((prod) => {
    const catId = prod.categoryId?._id || prod.categoryId;
    if (categoryId && String(catId) !== String(categoryId)) return false;
    if (categoryId && subcategory && (prod.subcategory || 'General') !== subcategory) return false;

    if (show === 'bestsellers') {
      if (!(prod.isFeatured || (prod.tags || []).includes('Bestseller'))) return false;
    } else if (show === 'deals') {
      if (getProductPricing(prod).discountPercent < 10) return false;
    } else if (show === 'under50') {
      if (getProductPricing(prod).price > 50) return false;
    } else if (show === 'saved') {
      if (!savedIds.includes(prod._id)) return false;
    }

    if (!q) return true;
    return [prod.name, prod.brand, prod.subcategory, prod.categoryId?.name, prod.description, ...(prod.tags || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
};

const Chip = ({ active, onClick, children, size = 'md' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`shrink-0 ${size === 'sm' ? 'h-9 px-4 text-[13.5px]' : 'h-10 px-4 text-[14px]'} rounded-full font-medium whitespace-nowrap border transition-colors focus-ring ${
      active
        ? 'bg-[#222222] border-[#222222] text-white'
        : 'bg-white border-[#E6E6E6] text-[#222222] hover:border-[#222222]'
    }`}
  >
    {children}
  </button>
);

/** Same sheet language as Kitchens: bottom sheet on phones, centred dialog on larger screens. */
const FilterSheet = ({ initial, subcategories = [], countFor, onApply, onClose }) => {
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
    <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="mm-filters-title">
      <button type="button" aria-label="Close filters" onClick={onClose} className="absolute inset-0 bg-black/40 animate-fade-in cursor-default" />

      <div className="relative w-full sm:max-w-[520px] max-h-[90dvh] flex flex-col bg-white rounded-t-[28px] sm:rounded-[28px] shadow-float animate-sheet-up">
        <header className="relative flex items-center justify-center h-16 border-b border-[#EBEBEB] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute left-3 w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#F3F3F3] transition-colors focus-ring"
          >
            <X className="w-[18px] h-[18px]" strokeWidth={2.2} />
          </button>
          <h2 id="mm-filters-title" className="text-[16px] font-semibold">Filters</h2>
        </header>

        <div className="overflow-y-auto overscroll-contain px-5 sm:px-6">
          {subcategories.length > 1 && (
            <section className="py-6 border-b border-[#EBEBEB]">
              <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">Category</h3>
              <div className="flex flex-wrap gap-2">
                <Chip active={!draft.subcategory} onClick={() => set({ subcategory: '' })}>
                  All
                </Chip>
                {subcategories.map((sub) => (
                  <Chip
                    key={sub.name}
                    active={draft.subcategory === sub.name}
                    onClick={() => set({ subcategory: sub.name })}
                  >
                    {sub.name}
                  </Chip>
                ))}
              </div>
            </section>
          )}
          <section className="py-6 border-b border-[#EBEBEB]">
            <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">Sort by</h3>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((o) => (
                <Chip key={o.value} active={draft.sort === o.value} onClick={() => set({ sort: o.value })}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </section>
          <section className="py-6">
            <h3 className="text-[18px] font-semibold tracking-[-0.01em] text-[#222222] mb-4">Show</h3>
            <div className="flex flex-wrap gap-2">
              {QUICK_FILTERS.map((o) => (
                <Chip key={o.id} active={draft.show === o.id} onClick={() => set({ show: o.id })}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </section>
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
            {resultCount === 0 ? 'No items match' : `Show ${resultCount} item${resultCount !== 1 ? 's' : ''}`}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
};

const FULL_GRID =
  'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5';

/* ───────────────────────── Horizontal Arrow Carousel ───────────────────────── */

const ShelfArrow = ({ dir, disabled, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={dir < 0 ? 'Scroll left' : 'Scroll right'}
    className="w-8 h-8 rounded-full border border-[#E5E0D8] bg-white hover:border-[#222222] text-[#222222] flex items-center justify-center transition-colors disabled:opacity-30 disabled:hover:border-[#E5E0D8] disabled:cursor-not-allowed focus-ring"
  >
    {dir < 0 ? (
      <ChevronLeft className="w-4 h-4" strokeWidth={2.5} />
    ) : (
      <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
    )}
  </button>
);

const AisleCarousel = ({
  id,
  title,
  subtitle,
  count,
  onAction,
  badge,
  children,
  className = '',
}) => {
  const scroller = useRef(null);
  const [edges, setEdges] = useState({ prev: false, next: true });

  const updateEdges = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      prev: el.scrollLeft > 6,
      next: el.scrollLeft + el.clientWidth < el.scrollWidth - 6,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    updateEdges();
    el.addEventListener('scroll', updateEdges, { passive: true });
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', updateEdges);
      ro.disconnect();
    };
  }, [updateEdges, count]);

  const page = (dir) => {
    const el = scroller.current;
    if (!el) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 16;
    el.scrollBy({ left: dir * (el.clientWidth * 0.85 + gap), behavior: 'smooth' });
  };

  const heading = (
    <>
      {title}
      {onAction && (
        <ChevronRight
          className="w-5 h-5 mt-[3px] transition-transform duration-300 group-hover:translate-x-0.5"
          strokeWidth={2.6}
        />
      )}
    </>
  );

  return (
    <section aria-labelledby={id} className={className}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2
              id={id}
              className="text-[20px] sm:text-[22px] font-bold tracking-[-0.025em] text-[#222222] leading-tight"
            >
              {onAction ? (
                <button
                  type="button"
                  onClick={onAction}
                  className="group inline-flex items-center min-h-[44px] py-1 gap-0.5 rounded-md focus-ring text-left"
                >
                  {heading}
                </button>
              ) : (
                heading
              )}
            </h2>
            {badge}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[13.5px] text-[#7A736D] truncate">{subtitle}</p>
          )}
        </div>

        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <ShelfArrow dir={-1} disabled={!edges.prev} onClick={() => page(-1)} />
          <ShelfArrow dir={1} disabled={!edges.next} onClick={() => page(1)} />
        </div>
      </div>

      <div
        ref={scroller}
        className="mt-3.5 sm:mt-5 -mx-4 px-4 scroll-px-4 sm:-mx-1 sm:px-1 flex gap-3 sm:gap-4 overflow-x-auto scrollbar-none snap-x scroll-smooth pb-2"
      >
        {children}
      </div>
    </section>
  );
};

/* ───────────────────────── Main Storefront Page ───────────────────────── */

const MinuteManHome = () => {
  const {
    addToCart,
    cartCount,
    cartSubtotalPaise,
    cartItems,
    updateQuantity,
    setDeliveryHostelId,
  } = useMinuteManCart();
  const { ids: savedIds, isSaved, toggle: toggleSaved } = useSavedItems('groceries');

  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const overviewScrollRef = useRef(0);
  const pendingOverviewScrollRef = useRef(null);
  const prevCategoryParamRef = useRef(searchParams.get('category') || '');
  const initialCategories = getCachedMinuteManCategories();
  const initialDestination = getCachedMinuteManDestination();
  const initialLocationId = initialDestination?.location?._id || '';
  const initialQuery = searchParams.get('q') || '';
  const initialCategoryName = searchParams.get('category') || '';
  const initialSubcategory = searchParams.get('sub') || '';
  const initialSelectedCategory =
    initialCategoryName && initialCategories
      ? initialCategories.find((c) => c.name === initialCategoryName)?._id || ''
      : '';
  const initialProducts = initialDestination ? getCachedMinuteManProducts(initialLocationId) : null;

  const [categories, setCategories] = useState(() => initialCategories || []);
  const [allProducts, setAllProducts] = useState(() => initialProducts || []);
  const [selectedCategory, setSelectedCategory] = useState(initialSelectedCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategory);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [quickFilter, setQuickFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [loading, setLoading] = useState(() => !initialProducts);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(() => Boolean(initialProducts));
  const [error, setError] = useState(null);

  const [destination, setDestination] = useState(() => initialDestination);
  const [destinationReady, setDestinationReady] = useState(() => Boolean(initialDestination));
  const [categoriesReady, setCategoriesReady] = useState(() => Boolean(initialCategories));
  const [isDestinationModalOpen, setIsDestinationModalOpen] = useState(false);
  const [selectedProductForModal, setSelectedProductForModal] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  // Debounce search input cleanly (140ms) for smooth instant filtering
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 140);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch destination & categories on mount
  useEffect(() => {
    let active = true;

    fetchMinuteManDestination().then((resolved) => {
      if (!active) return;
      if (resolved) {
        setDestination(resolved);
        if (resolved.hostel?._id) {
          setDeliveryHostelId(resolved.hostel._id);
        }
      }
      setDestinationReady(true);
    });

    fetchMinuteManCategories().then((data) => {
      if (!active) return;
      setCategories(data || []);
      setCategoriesReady(true);
    });

    return () => {
      active = false;
    };
  }, [setDeliveryHostelId]);

  // Sync inbound URL params (?q=, ?category=, ?sub=)
  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null && q !== searchQuery) {
      setSearchQuery(q);
      setDebouncedQuery(q);
    }
    const sub = searchParams.get('sub') || '';
    if (sub !== selectedSubcategory) setSelectedSubcategory(sub);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Layout effects, so the view switch and its scroll happen before the browser paints.
  useLayoutEffect(() => {
    const categoryName = searchParams.get('category') || '';
    const prev = prevCategoryParamRef.current;
    prevCategoryParamRef.current = categoryName;

    // Left an aisle (back button, browser back, nav link) → return to the aisle overview
    if (prev && !categoryName) {
      setSelectedCategory('');
      setSelectedSubcategory('');
      setSearchQuery('');
      setDebouncedQuery('');
      setQuickFilter('all');
      setSortBy('featured');
      pendingOverviewScrollRef.current = overviewScrollRef.current;
    } else if (categoryName && prev !== categoryName) {
      // Entered an aisle (including browser Forward) → start at its top
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    // Only URL changes count here: openCategory sets selectedCategory before the
    // router updates the URL, and reacting to that in-between render made the
    // page flash back to the overview (the jitter).
  }, [searchParams]);

  // Restore the overview's scroll once it has rendered, not a frame later
  useLayoutEffect(() => {
    if (selectedCategory || pendingOverviewScrollRef.current === null) return;
    window.scrollTo({ top: pendingOverviewScrollRef.current, behavior: 'instant' });
    pendingOverviewScrollRef.current = null;
  }, [selectedCategory]);

  useEffect(() => {
    const categoryName = searchParams.get('category') || '';
    if (!categoryName || categories.length === 0) return;
    const match = categories.find((c) => c.name === categoryName);
    if (match?._id && match._id !== selectedCategory) {
      setSelectedCategory(match._id);
    }
  }, [searchParams, categories, selectedCategory]);

  const locationId = destination?.location?._id || '';

  // Load full hub catalogue once per locationId (all ~148 real Blinkit SKUs in one fast cached call)
  const loadCatalogue = useCallback(
    async (isCancelled = () => false) => {
      const cached = getCachedMinuteManProducts(locationId);
      if (cached) {
        setAllProducts(cached);
        setLoading(false);
        setHasLoadedOnce(true);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const list = await fetchMinuteManProducts(locationId);
        if (isCancelled()) return;
        setAllProducts(list || []);
      } catch {
        if (isCancelled()) return;
        setError('Unable to load products from Minute Man store. Please try again.');
        toast.error('Failed to load Minute Man catalogue');
      } finally {
        if (!isCancelled()) {
          setLoading(false);
          setHasLoadedOnce(true);
        }
      }
    },
    [locationId]
  );

  useEffect(() => {
    if (!destinationReady) return undefined;
    let cancelled = false;
    loadCatalogue(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [destinationReady, loadCatalogue]);

  // Keep URL cleanly in sync when user chooses an aisle / subcategory / search
  const buildParams = useCallback(
    (nextCatId, nextSub, nextQ) => {
      const params = new URLSearchParams();
      if (nextCatId) {
        const cat = categories.find((c) => c._id === nextCatId);
        if (cat?.name) params.set('category', cat.name);
      }
      if (nextSub) params.set('sub', nextSub);
      if (nextQ && nextQ.trim()) params.set('q', nextQ.trim());
      return params;
    },
    [categories]
  );

  // Refinements inside a view replace the entry (and keep its history state)
  const syncUrl = useCallback(
    (nextCatId, nextSub, nextQ) => {
      setSearchParams(buildParams(nextCatId, nextSub, nextQ), { replace: true, state: location.state });
    },
    [buildParams, location.state, setSearchParams]
  );

  // Entering an aisle pushes a history entry, so Back returns to the aisle overview
  const openCategory = useCallback(
    (catId) => {
      overviewScrollRef.current = window.scrollY;
      setSelectedCategory(catId);
      setSelectedSubcategory('');
      setSearchQuery('');
      setDebouncedQuery('');
      setQuickFilter('all');
      setSortBy('featured');
      setSearchParams(buildParams(catId, '', ''), { state: { mmFromAisles: true } });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [buildParams, categories, setSearchParams]
  );

  const backToAisles = useCallback(() => {
    if (location.state?.mmFromAisles) {
      navigate(-1);
      return;
    }
    // Landed directly on an aisle URL: swap it for the overview in place
    setSearchParams({}, { replace: true });
  }, [location.state, navigate, setSearchParams]);

  const selectSubcategory = useCallback(
    (subName) => {
      setSelectedSubcategory(subName);
      syncUrl(selectedCategory, subName, searchQuery);
    },
    [selectedCategory, searchQuery, syncUrl]
  );

  const resetFilters = useCallback(() => {
    setSelectedCategory('');
    setSelectedSubcategory('');
    setSearchQuery('');
    setDebouncedQuery('');
    setQuickFilter('all');
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const handleDestinationUpdated = (newDest) => {
    setCachedMinuteManDestination(newDest);
    setDestination(newDest);
    if (newDest.hostel?._id) {
      setDeliveryHostelId(newDest.hostel._id);
    }
  };

  const getProductCartQty = useCallback(
    (prodId) => {
      const item = cartItems.find((ci) => ci.productId === prodId);
      return item ? item.quantity : 0;
    },
    [cartItems]
  );

  // Sort comparator shared across all views
  const sortProducts = useCallback(
    (list) => {
      const copy = [...list];
      const stockRank = (p) => ((p.availableStock || 0) > 0 ? 0 : 1);
      copy.sort((a, b) => {
        const stockDiff = stockRank(a) - stockRank(b);
        if (stockDiff !== 0) return stockDiff;
        if (sortBy === 'price_asc') return (a.sellingPrice || 0) - (b.sellingPrice || 0);
        if (sortBy === 'price_desc') return (b.sellingPrice || 0) - (a.sellingPrice || 0);
        if (sortBy === 'name_asc') return String(a.name || '').localeCompare(String(b.name || ''));
        if (sortBy === 'discount_desc') {
          return getProductPricing(b).discountPercent - getProductPricing(a).discountPercent;
        }
        // Recommended: featured first, then discount, then name
        const featDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
        if (featDiff !== 0) return featDiff;
        return getProductPricing(b).discountPercent - getProductPricing(a).discountPercent;
      });
      return copy;
    },
    [sortBy]
  );

  // Organize categories & aisle shelves cleanly
  const { categoryTiles, orderedSections, topDeals } = useMemo(() => {
    const byCategory = new Map();
    for (const prod of allProducts) {
      const catId = prod.categoryId?._id || prod.categoryId;
      if (!catId) continue;
      if (!byCategory.has(catId)) byCategory.set(catId, []);
      byCategory.get(catId).push(prod);
    }

    const rankOf = (name) => {
      const i = FEATURED_AISLE_ORDER.indexOf(name);
      return i === -1 ? FEATURED_AISLE_ORDER.length : i;
    };

    const sortedCats = [...categories].sort((a, b) => rankOf(a.name) - rankOf(b.name));

    const sections = sortedCats.map((cat) => {
      const items = sortProducts(byCategory.get(cat._id) || []);
      const fallbackCover = items.find((p) => p.image)?.image || PACKSHOT_FALLBACK;
      const { src, isStudioCutout } = resolveMinuteManCategoryImage(cat, fallbackCover);
      return {
        category: cat,
        items,
        cover: src,
        isStudioCutout,
        theme: getCategoryTheme(cat),
      };
    });

    const deals = [...allProducts]
      .filter((p) => (p.availableStock || 0) > 0 && getProductPricing(p).discountPercent >= 12)
      .sort((a, b) => getProductPricing(b).discountPercent - getProductPricing(a).discountPercent)
      .slice(0, 14);

    return {
      categoryTiles: sections,
      orderedSections: sections.filter((s) => s.items.length > 0),
      topDeals: deals,
    };
  }, [allProducts, categories, sortProducts]);

  // Active category details & Blinkit-style subcategory list
  const activeCategoryObj = useMemo(
    () => categories.find((c) => c._id === selectedCategory) || null,
    [categories, selectedCategory]
  );

  const subcategoriesForActive = useMemo(() => {
    if (!selectedCategory) return [];
    const map = new Map();
    for (const prod of allProducts) {
      const catId = prod.categoryId?._id || prod.categoryId;
      if (String(catId) !== String(selectedCategory)) continue;
      const sub = prod.subcategory || 'General';
      if (!map.has(sub)) {
        map.set(sub, {
          name: sub,
          count: 0,
          icon: getSubcategoryIcon(sub, prod.image),
          fallbackImage: prod.image,
        });
      }
      map.get(sub).count += 1;
    }
    const order = SUBCATEGORY_ORDER[activeCategoryObj?.name] || [];
    const rank = (name) => {
      const idx = order.indexOf(name);
      return idx === -1 ? order.length : idx;
    };
    return Array.from(map.values()).sort((a, b) => rank(a.name) - rank(b.name));
  }, [allProducts, selectedCategory, activeCategoryObj]);

  // Filtered product list when browsing a category, searching, or using a filter
  const filteredProducts = useMemo(
    () =>
      sortProducts(
        matchProducts(allProducts, {
          categoryId: selectedCategory,
          subcategory: selectedSubcategory,
          show: quickFilter,
          query: debouncedQuery,
          savedIds,
        })
      ),
    [allProducts, selectedCategory, selectedSubcategory, quickFilter, debouncedQuery, savedIds, sortProducts]
  );

  const activeFilters = { sort: sortBy, show: quickFilter, subcategory: selectedSubcategory };
  const activeFilterCount = countActive(activeFilters);
  const countForDraft = (draft) =>
    matchProducts(allProducts, {
      categoryId: selectedCategory,
      subcategory: draft.subcategory,
      show: draft.show,
      query: debouncedQuery,
      savedIds,
    }).length;

  // Similar products for ProductDetailModal
  const similarProductsForModal = useMemo(() => {
    if (!selectedProductForModal) return [];
    const targetCat = selectedProductForModal.categoryId?._id || selectedProductForModal.categoryId;
    return allProducts
      .filter((p) => {
        const c = p.categoryId?._id || p.categoryId;
        return String(c) === String(targetCat) && p._id !== selectedProductForModal._id;
      })
      .slice(0, 4);
  }, [allProducts, selectedProductForModal]);

  // Compute total bag MRP savings for the floating bag pill
  const bagSavingsRupees = useMemo(() => {
    let saved = 0;
    for (const item of cartItems) {
      const match = allProducts.find((p) => p._id === item.productId);
      if (match) {
        const pricing = getProductPricing(match);
        if (pricing.hasDiscount) saved += pricing.savings * item.quantity;
      }
    }
    return Math.round(saved);
  }, [cartItems, allProducts]);

  const isBrowseOverview =
    !selectedCategory && !debouncedQuery.trim() && quickFilter === 'all' && sortBy === 'featured';
  const isCategorySplitView = Boolean(selectedCategory);
  const inAisle = isCategorySplitView && Boolean(activeCategoryObj);
  const bagThumbs = cartItems.slice(-3).reverse();

  const pendingCategoryParam = Boolean(searchParams.get('category')) && !categoriesReady;
  const showSkeleton =
    !hasLoadedOnce ||
    pendingCategoryParam ||
    (isBrowseOverview && !categoriesReady) ||
    (loading && allProducts.length === 0);

  const destinationLabel = destination?.hostel?.name
    ? `${destination.hostel.name}${destination?.block?.name ? `, ${destination.block.name}` : ''}${
        destination?.roomNumber ? ` · Room ${destination.roomNumber}` : ''
      }`
    : 'Choose your hostel';

  return (
    <div className="min-h-screen bg-white text-[#1F1B18] pb-16 sm:pb-24">
      {/* Title, search, address and filters — stacked cleanly on mobile, one row on desktop */}
      <header className="container-wide pt-5 sm:pt-12 pb-5 sm:pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-5">
          <div className="min-w-0">
            {inAisle ? (
              <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={backToAisles}
                  aria-label="Back to all aisles"
                  title="Back to aisles"
                  className="group shrink-0 w-11 h-11 sm:w-10 sm:h-10 rounded-full border border-[#E6E6E6] bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.04)] hover:border-[#222222]/25 hover:bg-[#FAFAFA] hover:shadow-[0_4px_14px_rgba(0,0,0,0.09)] active:scale-[0.94] active:bg-[#F4F4F4] active:shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center transition-all duration-200 ease-out focus-ring"
                >
                  <ArrowLeft
                    className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] transition-transform duration-200 ease-out group-hover:-translate-x-0.5"
                    strokeWidth={2.2}
                  />
                </button>
                <h1 className="text-[24px] sm:text-[36px] font-bold tracking-[-0.035em] leading-[1.1] text-[#222222] truncate">
                  {activeCategoryObj.name}
                </h1>
              </div>
            ) : (
              <h1 className="text-[26px] min-[390px]:text-[28px] sm:text-[36px] font-bold tracking-[-0.035em] leading-[1.1] text-[#222222]">
                Fresh groceries, <span className="text-[#E23744] whitespace-nowrap">in minutes.</span>
              </h1>
            )}
          </div>

          <div className="flex flex-wrap md:flex-nowrap items-center gap-2 w-full lg:w-auto min-w-0">
            <label className="relative w-full md:w-auto md:flex-1 min-w-0 lg:flex-none lg:w-[280px]">
              <span className="sr-only">{inAisle ? `Search in ${activeCategoryObj.name}` : 'Search milk, bread, chips, maggi, paneer'}</span>
              <Search
                className="w-4 h-4 text-[#6A6A6A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2.4}
              />
              <input
                type="search"
                data-page-search
                placeholder={inAisle ? 'Search this aisle' : 'Search milk, bread, chips...'}
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  syncUrl(selectedCategory, selectedSubcategory, val);
                }}
                className="w-full h-11 sm:h-10 pl-11 pr-11 bg-[#F7F7F7] hover:bg-[#F2F2F2] focus:bg-white border border-transparent focus:border-[#222222] rounded-full text-[16px] sm:text-[14px] text-[#222222] placeholder-[#8C8C8C] focus:outline-none transition-colors [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDebouncedQuery('');
                    syncUrl(selectedCategory, selectedSubcategory, '');
                  }}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full hover:bg-[#EBEBEB] flex items-center justify-center text-[#6A6A6A]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </label>

            <button
              type="button"
              onClick={() => setIsDestinationModalOpen(true)}
              aria-label={`Delivering to ${destinationLabel}. Change address`}
              className="inline-flex items-center gap-2 h-11 sm:h-10 pl-3.5 pr-3 flex-1 md:flex-none md:w-auto md:max-w-[240px] min-w-0 rounded-full border border-[#DDDDDD] bg-white hover:border-[#222222] text-[14px] text-[#222222] transition-colors focus-ring"
            >
              <MapPin className="w-4 h-4 text-[#E23744] shrink-0" strokeWidth={2.4} />
              {!destinationReady && !destination ? (
                <span className="inline-block h-3.5 w-28 rounded-full bg-[#EBEBEB] animate-pulse" aria-hidden="true" />
              ) : (
                <span className="font-medium truncate">{destinationLabel}</span>
              )}
              <ChevronDown className="w-4 h-4 text-[#6A6A6A] shrink-0 ml-auto" />
            </button>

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
          </div>
        </div>
      </header>

      {/* ─── Main Storefront Body ─── */}
      <main className="container-wide pt-2 sm:pt-4">
        {showSkeleton ? (
          <div className="space-y-12" aria-busy="true" aria-label="Loading Minute Man grocery store">
            <div>
              <div className="h-7 w-44 rounded-lg bg-[#F3F0EA] animate-pulse" />
              <div className="mt-5 grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 gap-x-3 sm:gap-x-4 gap-y-5">
                {Array.from({ length: 16 }, (_, n) => (
                  <div key={n} className="flex flex-col items-center animate-pulse">
                    <div className="w-full aspect-[1/1.04] rounded-[18px] bg-[#F5F2EC]" />
                    <div className="mt-2.5 h-3.5 w-4/5 rounded bg-[#F3F0EA]" />
                  </div>
                ))}
              </div>
            </div>
            <div className={FULL_GRID}>
              {Array.from({ length: 10 }, (_, n) => (
                <div key={n} className="rounded-[20px] border border-[#EFECE8] overflow-hidden animate-pulse">
                  <div className="aspect-square bg-[#F5F2EC]" />
                  <div className="p-3.5 space-y-2.5">
                    <div className="h-3 w-1/2 rounded bg-[#F3F0EA]" />
                    <div className="h-4 w-5/6 rounded bg-[#F3F0EA]" />
                    <div className="h-6 w-2/3 rounded bg-[#F3F0EA] mt-3" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="py-20 text-center max-w-sm mx-auto">
            <Info className="w-8 h-8 mx-auto text-[#E23744]" strokeWidth={2} />
            <p className="mt-4 text-[18px] font-bold text-[#1F1B18]">Couldn&apos;t load the store</p>
            <p className="mt-1 text-[14.5px] text-[#7A736D]">{error}</p>
            <button type="button" onClick={() => loadCatalogue()} className="btn-secondary mt-6 text-[14px]">
              <RefreshCw className="w-3.5 h-3.5" /> Try again
            </button>
          </div>
        ) : isBrowseOverview ? (
          /* ═══════════════ BROWSE OVERVIEW (ALL 16 AISLES) ═══════════════ */
          <div className="space-y-14 sm:space-y-16">
            {/* 1. Shop by Aisle (16 Harmonized Studio Tiles) */}
            <section aria-labelledby="mm-shop-by-aisle">
              <div className="flex items-baseline justify-between gap-4">
                <h2
                  id="mm-shop-by-aisle"
                  className="text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#222222]"
                >
                  Shop by aisle
                </h2>
              </div>

              <div className="mt-4 sm:mt-6 grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 gap-x-2.5 sm:gap-x-4 gap-y-5 sm:gap-y-7">
                {categoryTiles.map(({ category, cover, isStudioCutout, items, theme }) => (
                  <button
                    key={category._id}
                    type="button"
                    onClick={() => openCategory(category._id)}
                    className="group flex flex-col items-center text-center rounded-[18px] focus-ring"
                  >
                    <span
                      style={{ backgroundColor: theme.bg }}
                      className="relative block w-full aspect-[1/1.02] rounded-[16px] sm:rounded-[18px] overflow-hidden transition-all duration-300 ease-airy group-hover:-translate-y-0.5 group-hover:shadow-[0_10px_22px_-10px_rgba(31,27,24,0.16)]"
                    >
                      <img
                        src={cover}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className={
                          isStudioCutout
                            ? 'w-full h-full object-contain p-1.5 sm:p-2.5 transition-transform duration-300 ease-airy group-hover:scale-[1.08]'
                            : 'w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]'
                        }
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = PACKSHOT_FALLBACK;
                        }}
                      />
                    </span>
                    <span className="mt-2 sm:mt-2.5 block px-0.5 text-[11.5px] min-[390px]:text-[12px] sm:text-[13px] font-medium leading-[1.25] tracking-[-0.01em] text-[#222222] group-hover:text-[#E23744] transition-colors line-clamp-2">
                      {category.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>


            {/* 3. One Curated Horizontal Carousel Per Aisle */}
            {orderedSections.map(({ category, items, theme }, sectionIdx) => (
              <AisleCarousel
                key={category._id}
                id={`mm-cat-${category._id}`}
                title={category.name}
                count={items.length}
                onAction={() => openCategory(category._id)}
              >
                {items.slice(0, 12).map((prod, prodIdx) => (
                  <div
                    key={prod._id}
                    className="shrink-0 w-[47%] min-[410px]:w-[45%] sm:w-[205px] lg:w-[218px] snap-start"
                  >
                    <GroceryProductCard
                      prod={prod}
                      inCartQty={getProductCartQty(prod._id)}
                      isSaved={isSaved(prod._id)}
                      onToggleSave={toggleSaved}
                      onOpen={setSelectedProductForModal}
                      onAdd={addToCart}
                      onUpdateQty={updateQuantity}
                      eager={sectionIdx === 0 && prodIdx < 6}
                    />
                  </div>
                ))}
              </AisleCarousel>
            ))}
          </div>
        ) : isCategorySplitView ? (
          /* ═══════════════ AISLE VIEW ═══════════════ */
          filteredProducts.length === 0 ? (
            <div className="py-20 text-center max-w-sm mx-auto">
              <Search className="w-7 h-7 mx-auto text-[#B0B0B0]" strokeWidth={2} />
              <p className="mt-4 text-[18px] font-semibold text-[#222222]">Nothing here yet</p>
              <p className="mt-1 text-[15px] text-[#6A6A6A]">Try another search or remove a filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubcategory('');
                  setSearchQuery('');
                  setDebouncedQuery('');
                  setQuickFilter('all');
                  setSortBy('featured');
                  syncUrl(selectedCategory, '', '');
                }}
                className="btn-secondary mt-6 text-[14px]"
              >
                Clear all
              </button>
            </div>
          ) : (
            <div className={FULL_GRID}>
              {filteredProducts.map((prod, idx) => (
                <GroceryProductCard
                  key={prod._id}
                  prod={prod}
                  inCartQty={getProductCartQty(prod._id)}
                  isSaved={isSaved(prod._id)}
                  onToggleSave={toggleSaved}
                  onOpen={setSelectedProductForModal}
                  onAdd={addToCart}
                  onUpdateQty={updateQuantity}
                  eager={idx < 10}
                />
              ))}
            </div>
          )
        ) : (
          /* ═══════════════ SEARCH / QUICK FILTER / SORTED GRID VIEW ═══════════════ */
          <div>
            <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3 text-[14.5px] text-[#6A6A6A]">
                <span className="tabular-nums">
                  <strong className="text-[#1F1B18]">{filteredProducts.length}</strong>{' '}
                  item{filteredProducts.length !== 1 ? 's' : ''}
                  {debouncedQuery.trim() && (
                    <>
                      {' '}for <span className="text-[#1F1B18] font-semibold">“{debouncedQuery.trim()}”</span>
                    </>
                  )}
                  {quickFilter !== 'all' && !debouncedQuery.trim() && (
                    <>
                      {' '}in{' '}
                      <span className="text-[#1F1B18] font-semibold">
                        {QUICK_FILTERS.find((q) => q.id === quickFilter)?.label}
                      </span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="shrink-0 h-10 sm:h-8 px-4 sm:px-3.5 rounded-full bg-[#F5F2EC] hover:bg-[#EAE5DD] text-[13.5px] sm:text-[13px] font-semibold text-[#1F1B18] focus-ring transition-colors"
                >
                  Clear all
                </button>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-20 text-center max-w-sm mx-auto">
                <ShoppingBag className="w-8 h-8 mx-auto text-[#B5AEA4]" strokeWidth={1.9} />
                <p className="mt-4 text-[18px] font-bold text-[#1F1B18]">
                  {quickFilter === 'saved' ? 'No saved groceries yet' : 'Nothing matches your search'}
                </p>
                <p className="mt-1 text-[14.5px] text-[#7A736D]">
                  {quickFilter === 'saved'
                    ? 'Tap the heart on any grocery pack to keep it here for quick reorders.'
                    : debouncedQuery
                    ? `We couldn't find “${debouncedQuery}”. Try milk, maggi, chips, or paneer.`
                    : 'Try another filter or explore all 16 aisles.'}
                </p>
                <button type="button" onClick={resetFilters} className="btn-secondary mt-6 text-[14px]">
                  Browse all aisles
                </button>
              </div>
            ) : (
              <div className={FULL_GRID}>
                {filteredProducts.map((prod, idx) => (
                  <GroceryProductCard
                    key={prod._id}
                    prod={prod}
                    inCartQty={getProductCartQty(prod._id)}
                    isSaved={isSaved(prod._id)}
                    onToggleSave={toggleSaved}
                    onOpen={setSelectedProductForModal}
                    onAdd={addToCart}
                    onUpdateQty={updateQuantity}
                    eager={idx < 10}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ─── Floating bag ─── */}
      {cartCount > 0 && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-7 inset-x-0 z-40 px-4 flex justify-center pointer-events-none animate-rise-in">
          <Link
            to="/minuteman/cart"
            aria-label={`View bag, ${cartCount} item${cartCount !== 1 ? 's' : ''}, ₹${formatRupeeClean(cartSubtotalPaise)}`}
            className="group pointer-events-auto w-full max-w-[400px] flex items-center gap-3 rounded-full bg-[#222222] hover:bg-black p-2 pl-2.5 text-white shadow-[0_20px_44px_-14px_rgba(0,0,0,0.5)] transition-colors focus-ring"
          >
            <span className="flex -space-x-3 shrink-0" aria-hidden="true">
              {bagThumbs.map((item) => (
                <span
                  key={item.productId}
                  className="w-10 h-10 rounded-full bg-white ring-2 ring-[#222222] group-hover:ring-black overflow-hidden p-1 transition-colors"
                >
                  <img
                    src={item.image || PACKSHOT_FALLBACK}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PACKSHOT_FALLBACK;
                    }}
                  />
                </span>
              ))}
            </span>

            <span className="flex-1 min-w-0">
              <span className="block text-[14.5px] font-semibold leading-tight tabular-nums truncate">
                {cartCount} item{cartCount !== 1 ? 's' : ''} · ₹{formatRupeeClean(cartSubtotalPaise)}
              </span>
              <span className="block mt-0.5 text-[12.5px] leading-tight text-white/60 truncate">
                {bagSavingsRupees > 0 ? (
                  <span className="text-[#86EFAC]">You save ₹{bagSavingsRupees}</span>
                ) : (
                  'Delivered to your room'
                )}
              </span>
            </span>

            <span className="shrink-0 inline-flex items-center gap-1.5 h-10 pl-4 pr-3.5 rounded-full bg-white text-[#222222] text-[14px] font-semibold">
              View bag
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.4} />
            </span>
          </Link>
        </div>
      )}

      {sheetOpen && (
        <FilterSheet
          initial={activeFilters}
          subcategories={inAisle && subcategoriesForActive.length > 1 ? subcategoriesForActive : []}
          countFor={countForDraft}
          onApply={(next) => {
            setSortBy(next.sort);
            setQuickFilter(next.show);
            if (next.subcategory !== selectedSubcategory) {
              selectSubcategory(next.subcategory);
            }
            setSheetOpen(false);
          }}
          onClose={closeSheet}
        />
      )}

      {/* ─── Modals ─── */}
      <ProductDetailModal
        product={selectedProductForModal}
        isOpen={Boolean(selectedProductForModal)}
        onClose={() => setSelectedProductForModal(null)}
        onAddToCart={addToCart}
        onUpdateQty={updateQuantity}
        inCartQty={selectedProductForModal ? getProductCartQty(selectedProductForModal._id) : 0}
        isSaved={selectedProductForModal ? isSaved(selectedProductForModal._id) : false}
        onToggleSave={toggleSaved}
        destinationHubName={destination?.location?.name}
        similarProducts={similarProductsForModal}
        onSelectProduct={setSelectedProductForModal}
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
