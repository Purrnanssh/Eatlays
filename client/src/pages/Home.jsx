import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CanteenCard from '../components/common/CanteenCard';
import { fetchShops, getCachedShops } from '../utils/shopsCache';
import { useMinuteManCart } from '../context/MinuteManCartContext';
import {
  fetchMinuteManCategories,
  fetchMinuteManDestination,
  fetchMinuteManProducts,
} from '../utils/minutemanCache';
import { GroceryCard, ServiceTrio, Shelf } from '../components/home/HomeSections';

const blinkitImg = (suffix, w = 900) =>
  `https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=${w}/da/cms-assets/cms/product/${suffix}`;

const DEFAULT_OUTLETS = [
  {
    _id: 'nescafe-campus',
    name: 'NesCafe',
    foodCourtId: { name: 'Campus Café' },
    description: 'Iced & hot coffees, toasted grilled sandwiches, creamy pastas, and peri-peri fries.',
    estimatedPreparationTime: 8,
    rating: '4.9',
    isOpen: true,
  },
  {
    _id: 'kitchen-ette-campus',
    name: 'Kitchen Ette',
    foodCourtId: { name: 'Campus Café' },
    description: 'Homestyle North Indian thalis, stuffed paranthas, dal makhani, and comfort bowls.',
    estimatedPreparationTime: 12,
    rating: '4.8',
    isOpen: true,
  },
  {
    _id: 'chai-sutta-campus',
    name: 'Chai Sutta Bar',
    foodCourtId: { name: 'Campus Café' },
    description: 'Adrak & elaichi kulhad chai, warm bun maska, and cheese masala maggi.',
    estimatedPreparationTime: 5,
    rating: '4.8',
    isOpen: true,
  },
  {
    _id: 'soya-chaap-apt',
    name: 'Soya Chaap Amritsari Kulcha',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Tandoori malai chaap, crisp Amritsari kulchas, spicy rolls, and rich gravies.',
    estimatedPreparationTime: 14,
    rating: '4.9',
    isOpen: true,
  },
  {
    _id: 'south-city-apt',
    name: 'South City Café',
    foodCourtId: { name: 'Apartment Food Courts' },
    description: 'Crisp butter masala dosas, ghee podi idlis, medu vadas, and filter coffee.',
    estimatedPreparationTime: 8,
    rating: '4.8',
    isOpen: true,
  },
  {
    _id: 'oven-express-campus',
    name: 'Oven Express',
    foodCourtId: { name: 'Campus Café' },
    description: 'Stone-baked farmhouse pizzas, garlic breadsticks, calzones, and smash burgers.',
    estimatedPreparationTime: 12,
    rating: '4.8',
    isOpen: true,
  },
];

// Real Blinkit showcase fallback if the Minute Man API hasn't responded yet (integer paise).
const FALLBACK_GROCERIES = [
  { id: 'mm_milk', name: 'Amul Gold Full Cream Milk', brand: 'Amul', packageSize: '500 ml', sellingPrice: 3800, deliveryEta: '10 mins', image: blinkitImg('628c97e0-5ed4-425d-a667-1d3bfa6f0bde.png') },
  { id: 'mm_lays', name: "Lay's India's Magic Masala Potato Chips", brand: "Lay's", packageSize: '58 g', sellingPrice: 2500, deliveryEta: '9 mins', image: blinkitImg('rc-upload-1776398906000-172.png') },
  { id: 'mm_maggi', name: 'Maggi Masala 2-Minute Instant Noodles', brand: 'Maggi', packageSize: '280 g', sellingPrice: 6000, deliveryEta: '10 mins', image: blinkitImg('rc-upload-1778664014838-481.png') },
  { id: 'mm_coke', name: 'Coca-Cola Soft Drink', brand: 'Coca-Cola', packageSize: '750 ml', sellingPrice: 3800, mrp: 4000, deliveryEta: '10 mins', image: blinkitImg('0cd486df-ef71-4374-a3e1-159759a72787.png') },
  { id: 'mm_butter', name: 'Amul Salted Butter', brand: 'Amul', packageSize: '100 g', sellingPrice: 6600, deliveryEta: '10 mins', image: blinkitImg('rc-upload-1781155438653-138.png') },
  { id: 'mm_bhujia', name: "Haldiram's Aloo Bhujia", brand: "Haldiram's", packageSize: '210 g', sellingPrice: 5500, deliveryEta: '9 mins', image: blinkitImg('fa54b382-adc4-4918-9633-c39f726e3d1c.png') },
  { id: 'mm_fries', name: 'McCain French Fries', brand: 'McCain', packageSize: '420 g', sellingPrice: 9900, mrp: 12900, deliveryEta: '11 mins', image: blinkitImg('rc-upload-1784521384045-481.png') },
  { id: 'mm_nutella', name: 'Nutella Hazelnut Chocolate Spread', brand: 'Nutella', packageSize: '350 g', sellingPrice: 30600, mrp: 42900, deliveryEta: '11 mins', image: blinkitImg('rc-upload-1771780767527-1654.png') },
  { id: 'mm_cookies', name: 'Parle Hide & Seek Chocolate Chip Cookies', brand: 'Parle', packageSize: '200 g', sellingPrice: 4200, mrp: 6000, deliveryEta: '10 mins', image: blinkitImg('rc-upload-1776829632782-4.png') },
  { id: 'mm_paneer', name: 'Amul Fresh Malai Paneer', brand: 'Amul', packageSize: '200 g', sellingPrice: 9500, deliveryEta: '10 mins', image: blinkitImg('7a1700ee-dd38-49cf-b34e-171ff84ac0e7.png') },
  { id: 'mm_silk', name: 'Cadbury Dairy Milk Silk Oreo', brand: 'Cadbury', packageSize: '124 g', sellingPrice: 20500, mrp: 21500, deliveryEta: '10 mins', image: blinkitImg('rc-upload-1771857245207-493.png', 1080) },
  { id: 'mm_banana', name: 'Fresh Banana', brand: 'Farm Fresh', packageSize: '3 pcs', sellingPrice: 4500, mrp: 5800, deliveryEta: '10 mins', image: blinkitImg('rc-upload-1781861811153-216.png') },
];

// Curated showcase aisles for the Home grocery shelf (balanced variety across top grocery aisles)
const SHOWCASE_AISLE_ORDER = [
  'Dairy, Bread & Eggs',
  'Snacks & Munchies',
  'Cold Drinks & Juices',
  'Breakfast & Instant Food',
  'Fruits & Vegetables',
  'Bakery & Biscuits',
  'Sweet Tooth',
  'Sauces & Spreads',
  'Tea, Coffee & Milk Drinks',
  'Atta, Rice & Dal',
];

const selectBalancedShowcase = (list, limit = 15) => {
  const inStock = list.filter((p) => p?.image && p?.name && p?.sellingPrice && (p.availableStock ?? 1) > 0);
  const byAisle = new Map();
  for (const prod of inStock) {
    const aisle = typeof prod.categoryId === 'object' ? prod.categoryId?.name : prod.category;
    if (!byAisle.has(aisle)) byAisle.set(aisle, []);
    byAisle.get(aisle).push(prod);
  }
  for (const items of byAisle.values()) {
    items.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }

  // Round-robin pick across top aisles so Home showcases real variety (Milk, Chips, Coke, Maggi, Fruits, Cookies...)
  const picked = [];
  const seen = new Set();
  for (let round = 0; round < 3 && picked.length < limit; round++) {
    for (const aisle of SHOWCASE_AISLE_ORDER) {
      if (picked.length >= limit) break;
      const candidate = byAisle.get(aisle)?.[round];
      if (candidate && !seen.has(candidate._id)) {
        seen.add(candidate._id);
        picked.push(candidate);
      }
    }
  }
  return picked;
};

const Home = () => {
  const navigate = useNavigate();
  const { addToCart, updateQuantity, cartItems } = useMinuteManCart();

  const [allShops, setAllShops] = useState(() => getCachedShops() || DEFAULT_OUTLETS);
  const [groceries, setGroceries] = useState(FALLBACK_GROCERIES);

  useEffect(() => {
    let active = true;
    fetchShops().then((data) => {
      if (active && data) setAllShops(data);
    });
    fetchMinuteManCategories();
    fetchMinuteManDestination()
      .then((dest) => fetchMinuteManProducts(dest?.location?._id || ''))
      .then((list) => {
        const balanced = selectBalancedShowcase(list || [], 15);
        if (active && balanced.length >= 4) setGroceries(balanced);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const kitchens = useMemo(() => {
    const sorted = [...allShops].sort((a, b) => {
      const openDiff = Number(b.isOpen !== false) - Number(a.isOpen !== false);
      if (openDiff !== 0) return openDiff;
      return Number(b.isOrderable !== false) - Number(a.isOrderable !== false);
    });

    const open = sorted.filter((s) => s.isOpen !== false);
    const closed = sorted.filter((s) => s.isOpen === false);
    const seenOpenNames = new Set();
    const primaryOpen = [];
    const secondaryOpen = [];

    for (const shop of open) {
      const key = String(shop.name || '').trim().toLowerCase();
      if (key && !seenOpenNames.has(key)) {
        seenOpenNames.add(key);
        primaryOpen.push(shop);
      } else {
        secondaryOpen.push(shop);
      }
    }

    return [...primaryOpen, ...secondaryOpen, ...closed].slice(0, 12);
  }, [allShops]);

  const getCartQty = (prodId) => {
    if (!prodId) return 0;
    return cartItems.find((ci) => ci.productId === prodId)?.quantity || 0;
  };

  const openGrocery = (product, title) => {
    const catName = typeof product?.categoryId === 'object' ? product.categoryId?.name : '';
    if (catName) {
      navigate(`/minuteman?category=${encodeURIComponent(catName)}&q=${encodeURIComponent(title)}`);
    } else {
      navigate(`/minuteman?q=${encodeURIComponent(title)}`);
    }
  };

  const kitchenShelf = (
    <Shelf key="kitchens" title="Kitchens open now" to="/student/shops">
      {kitchens.map((shop, idx) => (
        <CanteenCard key={shop._id || shop.id} shop={shop} eager={idx < 5} compactOnMobile />
      ))}
    </Shelf>
  );

  const minuteManShelf = (
    <Shelf key="mm-shelf" title="Minute Man groceries" to="/minuteman">
      {groceries.map((product) => (
        <GroceryCard
          key={product._id || product.id}
          product={product}
          inCartQty={getCartQty(product._id)}
          onOpen={openGrocery}
          onAdd={addToCart}
          onUpdateQty={updateQuantity}
        />
      ))}
    </Shelf>
  );

  return (
    <div className="bg-white text-[#222222] pb-12 sm:pb-20">
      <div className="container-wide">
        <ServiceTrio />

        {kitchenShelf}
        {minuteManShelf}
      </div>
    </div>
  );
};

export default Home;
