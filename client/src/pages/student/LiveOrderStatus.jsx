import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChefHat,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { VegMark } from '../../components/common/CardBits';
import { createDemoActiveOrder } from '../../data/demoAccounts';

const APPLE_SPRING = { type: 'spring', stiffness: 480, damping: 36, mass: 0.65 };

const STATUS_STAGES = [
  {
    key: 'PENDING',
    title: 'Placed',
    icon: ShoppingBag,
    headline: 'Order sent to kitchen',
    summary: 'Your pre-order has reached NesCafe Counter 3 and is waiting for confirmation.',
    badge: 'Order placed',
    etaPrimary: '~9 min',
    etaSub: 'Estimated pickup',
  },
  {
    key: 'ACCEPTED',
    title: 'Accepted',
    icon: CheckCircle2,
    headline: 'Order accepted',
    summary: 'Counter 3 confirmed your tray and queued your dishes for fresh preparation.',
    badge: 'Accepted',
    etaPrimary: '~8 min',
    etaSub: 'Estimated pickup',
  },
  {
    key: 'PREPARING',
    title: 'Preparing',
    icon: ChefHat,
    headline: 'Preparing your order',
    summary: null, // uses live order counterNote
    badge: 'Preparing',
    etaPrimary: null, // uses live ticking countdown
    etaSub: null,
  },
  {
    key: 'READY',
    title: 'Ready',
    icon: PackageCheck,
    headline: 'Ready for pickup',
    summary: 'Your order is packed warm and waiting at EatLays Fast Counter 3.',
    badge: 'Ready for pickup',
    etaPrimary: 'Ready now',
    etaSub: 'At Counter 3',
  },
  {
    key: 'COMPLETED',
    title: 'Collected',
    icon: Store,
    headline: 'Order collected',
    summary: 'Picked up from NesCafe Counter 3. Hope you enjoy your meal.',
    badge: 'Collected',
    etaPrimary: 'Collected',
    etaSub: 'Enjoy your meal',
  },
];

const formatTime = (iso) => {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
};

const formatCountdown = (totalSeconds) => {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const LiveOrderStatus = () => {
  const { user } = useAuth();
  const [order] = useState(() => createDemoActiveOrder());
  const [statusKey, setStatusKey] = useState('PREPARING');
  const [secondsLeft, setSecondsLeft] = useState(5 * 60 + 48);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Keep Navbar order pill synced when switching stages
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('eatlays:demo-order-status', { detail: statusKey }));
  }, [statusKey]);

  // Gentle live countdown while preparing
  useEffect(() => {
    if (statusKey !== 'PREPARING') return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 45 ? prev - 1 : 5 * 60 + 48));
    }, 1000);
    return () => clearInterval(timer);
  }, [statusKey]);

  const currentStageIndex = useMemo(
    () => Math.max(STATUS_STAGES.findIndex((s) => s.key === statusKey), 0),
    [statusKey]
  );
  const currentStage = STATUS_STAGES[currentStageIndex];
  const minsApprox = Math.max(1, Math.ceil(secondsLeft / 60));

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success(
        statusKey === 'PREPARING'
          ? 'Kitchen is freshly preparing your order'
          : `Status synced · ${currentStage.badge}`
      );
    }, 420);
  };

  const getItemStageTag = (item) => {
    if (statusKey === 'PENDING') return 'Queued';
    if (statusKey === 'ACCEPTED') return 'Confirmed';
    if (statusKey === 'PREPARING') return item.prepNote || 'Preparing fresh';
    if (statusKey === 'READY') return 'Packed & warm';
    return 'Collected';
  };

  const getStageMeta = (idx, isCurrent, isPassed) => {
    if (idx === 0) return formatTime(order.createdAt);
    if (idx === 1) return isPassed || isCurrent ? formatTime(order.acceptedAt) : 'Next';
    if (idx === 2) {
      if (isCurrent) return 'Cooking fresh';
      if (isPassed) return formatTime(order.preparingAt);
      return 'Up next';
    }
    if (idx === 3) {
      if (isCurrent) return 'At Counter 3';
      if (isPassed) return 'Done';
      return `~${minsApprox} min`;
    }
    return isCurrent ? 'Done' : 'At counter';
  };

  const etaPrimary =
    statusKey === 'PREPARING' ? `~${minsApprox} min` : currentStage.etaPrimary;
  const etaSub =
    statusKey === 'PREPARING'
      ? `${formatCountdown(secondsLeft)} remaining`
      : currentStage.etaSub;
  const narrativeCopy =
    statusKey === 'PREPARING' ? order.counterNote : currentStage.summary;

  return (
    <div className="min-h-screen bg-white text-[#222222] pb-20 sm:pb-28">
      <div className="container-wide">
        {/* Editorial page header — exact back button & typography from Kitchens & Minute Man, zero horizontal lines */}
        <header className="pt-5 sm:pt-10 pb-6 sm:pb-9">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <Link
                to="/student/shops"
                aria-label="Back to kitchens"
                title="Back to kitchens"
                className="group shrink-0 w-11 h-11 sm:w-10 sm:h-10 rounded-full border border-[#E6E6E6] bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.04)] hover:border-[#222222]/25 hover:bg-[#FAFAFA] hover:shadow-[0_4px_14px_rgba(0,0,0,0.09)] active:scale-[0.94] active:bg-[#F4F4F4] active:shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center transition-all duration-200 ease-out focus-ring"
              >
                <ArrowLeft
                  className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] transition-transform duration-200 ease-out group-hover:-translate-x-0.5"
                  strokeWidth={2.2}
                />
              </Link>

              <div className="min-w-0">
                <h1 className="text-[24px] sm:text-[34px] font-bold tracking-[-0.035em] leading-[1.08] text-[#222222] truncate">
                  {currentStage.headline}
                </h1>
                <p className="mt-1 text-[13.5px] sm:text-[14.5px] text-[#6A6A6A] tabular-nums truncate">
                  #{order.orderNumber} · <span className="hidden sm:inline">Placed at </span>
                  {formatTime(order.createdAt)} ·{' '}
                  {order.orderType === 'TAKEAWAY' ? 'Takeaway' : 'Dine in'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh order status"
              title="Refresh status"
              className="shrink-0 w-11 h-11 sm:w-10 sm:h-10 rounded-full border border-[#E6E6E6] bg-white text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.04)] hover:border-[#222222]/25 hover:bg-[#FAFAFA] hover:shadow-[0_4px_14px_rgba(0,0,0,0.09)] active:scale-[0.94] active:bg-[#F4F4F4] flex items-center justify-center transition-all duration-200 ease-out focus-ring"
            >
              <RefreshCw
                className={`w-[16px] h-[16px] sm:w-[17px] sm:h-[17px] ${isRefreshing ? 'animate-spin' : ''}`}
                strokeWidth={2.1}
              />
            </button>
          </div>
        </header>

        {/* Asymmetric 2-column workspace matching ShopDetails — pure surface & whitespace rhythm, zero divider lines */}
        <div className="grid grid-cols-1 min-[900px]:grid-cols-[minmax(0,1fr)_328px] lg:grid-cols-[minmax(0,1fr)_356px] xl:grid-cols-[minmax(0,1fr)_384px] gap-8 min-[900px]:gap-x-9 lg:gap-x-12 xl:gap-x-16 min-[900px]:gap-y-10 lg:gap-y-12 items-start">
          {/* 1. Hero Preparation Surface */}
          <section
            aria-label="Kitchen preparation progress"
            className="min-w-0 min-[900px]:col-start-1 min-[900px]:row-start-1 rounded-[28px] bg-[#F7F7F7] p-6 sm:p-8 lg:p-9"
          >
            {/* Kitchen identity + big editorial ETA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <Link
                to={`/student/shop/${order.shopId._id}`}
                className="group flex items-center gap-3.5 sm:gap-4 min-w-0 rounded-2xl focus-ring"
              >
                <div className="relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-[16px] overflow-hidden bg-[#ECEAE4] shrink-0">
                  <img
                    src={order.shopId.image}
                    alt={order.shopId.name}
                    className="w-full h-full object-cover transition-transform duration-500 ease-airy group-hover:scale-[1.04]"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 rounded-[16px] ring-1 ring-inset ring-black/[0.06]"
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0">
                  <h2 className="text-[18px] sm:text-[20px] font-bold tracking-[-0.025em] text-[#222222] leading-tight truncate group-hover:underline decoration-[#222222]/30 underline-offset-4">
                    {order.shopId.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-[13.5px] sm:text-[14px] text-[#6A6A6A] truncate">
                    <span className="truncate">{order.shopId.location}</span>
                    <span className="text-[#C8C8C8] shrink-0" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#222222] font-medium tabular-nums shrink-0">
                      <Star className="w-3 h-3 fill-[#222222] text-[#222222]" />
                      {order.shopId.rating}
                    </span>
                  </p>
                </div>
              </Link>

              <div className="sm:text-right shrink-0">
                <p
                  className={`text-[30px] sm:text-[36px] font-bold tracking-[-0.04em] leading-none tabular-nums ${
                    statusKey === 'READY' ? 'text-[#16A34A]' : 'text-[#222222]'
                  }`}
                >
                  {etaPrimary}
                </p>
                <p className="mt-1.5 text-[13.5px] font-medium text-[#6A6A6A] tabular-nums">
                  {etaSub}
                </p>
              </div>
            </div>

            {/* Live kitchen note */}
            <div className="mt-7 sm:mt-8 min-h-[44px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={statusKey}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="text-[15px] sm:text-[16px] text-[#484848] leading-relaxed max-w-[540px]"
                >
                  {narrativeCopy}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Interactive 5-stage gliding progress strip — zero borders, zero horizontal lines */}
            <div className="mt-7 sm:mt-9">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[13px] font-semibold text-[#222222]">
                  Order progress
                </span>
                <span className="text-[12.5px] text-[#8C8C8C] tabular-nums">
                  Step {currentStageIndex + 1} of {STATUS_STAGES.length}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Order preparation stages"
                className="grid grid-cols-1 sm:grid-cols-5 gap-1.5 sm:gap-2"
              >
                {STATUS_STAGES.map((stage, idx) => {
                  const Icon = stage.icon;
                  const isPassed = currentStageIndex > idx;
                  const isCurrent = currentStageIndex === idx;
                  const stageMeta = getStageMeta(idx, isCurrent, isPassed);

                  return (
                    <button
                      key={stage.key}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      onClick={() => setStatusKey(stage.key)}
                      className={`relative rounded-[18px] px-3.5 py-3 sm:p-3.5 text-left transition-colors duration-200 focus-ring ${
                        isCurrent ? '' : 'hover:bg-white/60 active:scale-[0.985]'
                      }`}
                    >
                      {isCurrent && (
                        <motion.span
                          layoutId="order-active-stage"
                          transition={APPLE_SPRING}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[18px] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)]"
                        />
                      )}

                      <div className="relative z-[1] flex sm:flex-col items-center sm:items-start justify-between sm:justify-start gap-3 sm:gap-0">
                        <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-0 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center transition-colors duration-200 ${
                              isCurrent
                                ? stage.key === 'READY'
                                  ? 'bg-[#16A34A] text-white'
                                  : stage.key === 'COMPLETED'
                                  ? 'bg-[#222222] text-white'
                                  : 'bg-[#E23744] text-white'
                                : isPassed
                                ? 'bg-[#222222] text-white'
                                : 'bg-[#EAEAE6] text-[#8C8C8C]'
                            }`}
                          >
                            {isPassed ? (
                              <Check className="w-3.5 h-3.5" strokeWidth={2.7} />
                            ) : (
                              <Icon className="w-3.5 h-3.5" strokeWidth={2.2} />
                            )}
                          </span>

                          <div className="sm:mt-3 min-w-0">
                            <p
                              className={`text-[13.5px] leading-tight truncate ${
                                isCurrent || isPassed
                                  ? 'font-semibold text-[#222222]'
                                  : 'font-medium text-[#8C8C8C]'
                              }`}
                            >
                              {stage.title}
                            </p>
                            <p
                              className={`hidden sm:block mt-0.5 text-[12px] leading-snug truncate tabular-nums ${
                                isCurrent
                                  ? stage.key === 'READY'
                                    ? 'font-medium text-[#15803D]'
                                    : stage.key === 'COMPLETED'
                                    ? 'font-medium text-[#6A6A6A]'
                                    : 'font-medium text-[#E23744]'
                                  : isPassed
                                  ? 'text-[#6A6A6A]'
                                  : 'text-[#A0A0A0]'
                              }`}
                            >
                              {stageMeta}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`sm:hidden text-[12px] shrink-0 tabular-nums ${
                            isCurrent
                              ? stage.key === 'READY'
                                ? 'font-semibold text-[#15803D]'
                                : stage.key === 'COMPLETED'
                                ? 'font-medium text-[#6A6A6A]'
                                : 'font-semibold text-[#E23744]'
                              : isPassed
                              ? 'text-[#6A6A6A]'
                              : 'text-[#A0A0A0]'
                          }`}
                        >
                          {stageMeta}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Sticky Pickup Pass (second on mobile; sticky right column on desktop) */}
          <aside className="min-[900px]:col-start-2 min-[900px]:row-start-1 min-[900px]:row-span-2 min-[900px]:sticky min-[900px]:top-[100px]">
            <div className="rounded-[28px] bg-[#F7F7F7] p-6 sm:p-7 space-y-6">
              {/* Counter Token PIN */}
              <div>
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-semibold text-[#222222]">Pickup PIN</span>
                  <span className="text-[#6A6A6A]">Counter 3</span>
                </div>

                <div className="mt-3 rounded-[20px] bg-white px-6 py-6 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                  <p className="text-[40px] sm:text-[44px] font-bold tracking-[0.22em] pl-[0.22em] text-[#222222] tabular-nums leading-none">
                    {order.tokenPin}
                  </p>
                  <p
                    className={`mt-3 text-[13px] ${
                      statusKey === 'READY'
                        ? 'font-medium text-[#15803D]'
                        : 'text-[#6A6A6A]'
                    }`}
                  >
                    {statusKey === 'READY'
                      ? 'Ready — share at Counter 3'
                      : 'Show at EatLays fast counter'}
                  </p>
                </div>
              </div>

              {/* Clean order & payment summary — spaced by rhythm only, zero divider lines */}
              <div className="space-y-3 text-[14px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#6A6A6A]">Pickup at</span>
                  <span className="font-medium text-[#222222] text-right">
                    Campus Café · Counter 3
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#6A6A6A]">Ordered by</span>
                  <span className="font-medium text-[#222222] text-right truncate">
                    {user?.name || 'Aarav Sharma'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#6A6A6A]">Item subtotal</span>
                  <span className="font-medium text-[#222222] tabular-nums">
                    ₹{order.subtotal}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#6A6A6A]">Counter pickup</span>
                  <span className="font-medium text-[#222222]">Free</span>
                </div>
              </div>

              <div className="pt-2 flex items-baseline justify-between gap-4">
                <span className="text-[14.5px] font-semibold text-[#222222]">
                  Total paid
                </span>
                <span className="text-[22px] font-bold tracking-[-0.025em] text-[#222222] tabular-nums">
                  ₹{order.total}
                </span>
              </div>

              {/* Primary & secondary actions */}
              <div className="space-y-2.5 pt-1">
                <Link
                  to="/student/shops"
                  className="group w-full h-12 rounded-full bg-[#222222] hover:bg-black active:scale-[0.985] text-white text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all focus-ring"
                >
                  <span>Browse kitchens</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={2.2}
                  />
                </Link>

                <Link
                  to="/student/orders"
                  className="w-full h-11 rounded-full bg-white hover:bg-[#EFEFEF] active:scale-[0.985] text-[#222222] text-[14px] font-semibold inline-flex items-center justify-center transition-colors focus-ring"
                >
                  View all orders
                </Link>
              </div>
            </div>
          </aside>

          {/* 3. Open editorial dishes list directly on white canvas — zero borders, zero horizontal lines */}
          <section
            aria-labelledby="order-dishes-heading"
            className="min-w-0 min-[900px]:col-start-1 min-[900px]:row-start-2"
          >
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <h2
                  id="order-dishes-heading"
                  className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] text-[#222222]"
                >
                  Your dishes
                </h2>
                <span className="text-[14px] font-medium text-[#8C8C8C] tabular-nums">
                  {order.items.length}
                </span>
              </div>

              <span className="text-[13.5px] text-[#6A6A6A]">Paid via UPI</span>
            </div>

            <div className="space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.menuItemId}
                  className="flex items-center justify-between gap-4 p-3 -mx-3 rounded-[20px] hover:bg-[#F7F7F7] transition-colors"
                >
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                    <div className="relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-[16px] overflow-hidden bg-[#F5F4F1] shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="pointer-events-none absolute inset-0 rounded-[16px] ring-1 ring-inset ring-black/[0.05]"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <VegMark isVeg={item.isVeg} className="opacity-90" />
                        <p className="text-[15px] sm:text-[15.5px] font-semibold text-[#222222] tracking-[-0.012em] truncate">
                          {item.name}
                        </p>
                      </div>
                      <p className="mt-1 text-[13.5px] text-[#6A6A6A] tabular-nums truncate">
                        Qty {item.quantity} ·{' '}
                        <span
                          className={
                            statusKey === 'READY'
                              ? 'text-[#15803D] font-medium'
                              : statusKey === 'PREPARING'
                              ? 'text-[#222222] font-medium'
                              : 'text-[#6A6A6A]'
                          }
                        >
                          {getItemStageTag(item)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span className="text-[15.5px] font-semibold text-[#222222] tabular-nums shrink-0">
                    ₹{item.subtotal}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default LiveOrderStatus;
