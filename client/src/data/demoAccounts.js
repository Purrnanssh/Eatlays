/**
 * EatLays Demo Mode Accounts, Live Order Fixtures & Partner Portal Seed Data.
 * Enables instant, backend-independent demo sign-in for showcase environments
 * while leaving real backend authentication untouched for all other accounts.
 */

export const DEMO_SESSION_PREFIX = 'demo-session:';

export const DEMO_USER_ACCOUNT = {
  _id: 'demo-user-002',
  key: 'demo_user',
  name: 'Aarav Sharma',
  email: 'user2@email.com',
  role: 'STUDENT',
  college: 'Lovely Professional University',
  department: 'Computer Science',
  registrationNumber: '12204291',
  age: 20,
  gender: 'Prefer not to say',
  favoriteFoods: ['Caramel Cappuccino', 'Cheese Oregano Maggi', 'Cheesy Fries'],
  isActive: true,
  isDemoAccount: true,
};

export const DEMO_ADMIN_ACCOUNT = {
  _id: 'demo-admin-001',
  key: 'demo_admin',
  name: 'EatLays Partner Admin',
  email: 'admin@eatlays.com',
  role: 'ADMIN',
  college: 'Lovely Professional University',
  department: 'Partner Operations',
  isActive: true,
  isDemoAccount: true,
};

export const DEMO_CREDENTIALS = {
  user: {
    email: 'user2@email.com',
    password: 'user@123',
    label: 'Student Demo',
    destination: '/student/order-status',
  },
  admin: {
    email: 'admin@eatlays.com',
    aliases: ['admin@email.com'],
    password: 'admin@123',
    label: 'Admin Demo',
    destination: '/admin',
  },
};

const DEMO_ACCOUNT_DIRECTORY = [
  {
    emails: ['user2@email.com'],
    password: DEMO_CREDENTIALS.user.password,
    token: `${DEMO_SESSION_PREFIX}student`,
    account: DEMO_USER_ACCOUNT,
  },
  {
    emails: ['admin@eatlays.com', 'admin@email.com'],
    password: DEMO_CREDENTIALS.admin.password,
    token: `${DEMO_SESSION_PREFIX}admin`,
    account: DEMO_ADMIN_ACCOUNT,
  },
];

/**
 * Checks whether the submitted credentials match a configured demo account.
 * Returns:
 *   - { matchedEmail: false, user: null, token: null } -> not a demo email (fall through to real API)
 *   - { matchedEmail: true, user: null, token: null }  -> demo email with wrong password
 *   - { matchedEmail: true, user: {...}, token: '...' } -> valid demo login
 */
export const authenticateDemoAccount = (email, password) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const entry = DEMO_ACCOUNT_DIRECTORY.find((item) => item.emails.includes(normalizedEmail));

  if (!entry) {
    return { matchedEmail: false, user: null, token: null };
  }

  if (String(password || '') !== entry.password) {
    return { matchedEmail: true, user: null, token: null };
  }

  return {
    matchedEmail: true,
    token: entry.token,
    user: {
      ...entry.account,
      email: normalizedEmail,
    },
  };
};

export const resolveDemoUserFromToken = (token) => {
  if (!token || !String(token).startsWith(DEMO_SESSION_PREFIX)) return null;
  const entry = DEMO_ACCOUNT_DIRECTORY.find((item) => item.token === token);
  if (!entry) return null;

  try {
    const savedRaw = localStorage.getItem('eatlays_demo_user');
    if (savedRaw) {
      const parsed = JSON.parse(savedRaw);
      if (parsed && parsed.role === entry.account.role && parsed.isDemoAccount) {
        return { ...entry.account, ...parsed };
      }
    }
  } catch {
    // Ignore malformed local storage and return canonical demo profile
  }

  return { ...entry.account };
};

export const createDemoActiveOrder = () => {
  const placedAt = new Date(Date.now() - 4 * 60 * 1000);
  const acceptedAt = new Date(Date.now() - 3 * 60 * 1000);
  const preparingAt = new Date(Date.now() - 2 * 60 * 1000);

  return {
    _id: 'demo-preparing-4291',
    orderNumber: 'EL-204291',
    tokenPin: '4291',
    status: 'PREPARING',
    orderType: 'TAKEAWAY',
    paymentMethod: 'DEMO_UPI',
    paymentStatus: 'PAID',
    estimatedMinutesRemaining: 6,
    createdAt: placedAt.toISOString(),
    acceptedAt: acceptedAt.toISOString(),
    preparingAt: preparingAt.toISOString(),
    counterNote: 'Freshly brewing your Caramel Cappuccino and tossing hot Cheesy Fries at Counter 3.',
    shopId: {
      _id: 'nescafe-campus',
      name: 'NesCafe',
      location: 'Campus Café · Counter 3',
      foodCourtId: { name: 'Campus Café' },
      image: '/images/kitchens/nescafe-campus.webp',
      estimatedPreparationTime: 8,
      rating: '4.9',
    },
    items: [
      {
        menuItemId: 'demo-item-1',
        name: 'Caramel Cappuccino (Large)',
        quantity: 1,
        price: 110,
        subtotal: 110,
        isVeg: true,
        prepNote: 'Brewing espresso',
        image: '/images/dishes/nescafe-campus__caramel-cappuccino-large.webp',
      },
      {
        menuItemId: 'demo-item-2',
        name: 'Cheese Oregano Maggi',
        quantity: 1,
        price: 85,
        subtotal: 85,
        isVeg: true,
        prepNote: 'Simmering on stove',
        image: '/images/dishes/nescafe-campus__cheese-oregano-maggi.webp',
      },
      {
        menuItemId: 'demo-item-3',
        name: 'Cheesy Fries',
        quantity: 1,
        price: 95,
        subtotal: 95,
        isVeg: true,
        prepNote: 'Crisping fresh batch',
        image: '/images/dishes/nescafe-campus__cheesy-fries.webp',
      },
    ],
    subtotal: 290,
    pickupFee: 0,
    total: 290,
  };
};

export const DEMO_PAST_ORDERS = [
  {
    _id: 'demo-past-7823',
    orderNumber: 'EL-197823',
    tokenPin: '7823',
    status: 'COMPLETED',
    orderType: 'DINE_IN',
    paymentMethod: 'DEMO_UPI',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    shopId: {
      _id: 'kitchen-ette-campus',
      name: 'Kitchen Ette',
      location: 'Campus Café · Main Quad',
      foodCourtId: { name: 'Campus Café' },
      image: '/images/kitchens/kitchen-ette-campus.webp',
    },
    items: [
      {
        menuItemId: 'demo-past-1',
        name: 'Normal Thali',
        quantity: 1,
        price: 120,
        subtotal: 120,
        isVeg: true,
        image: '/images/dishes/kitchen-ette-campus__normal-thali.webp',
      },
      {
        menuItemId: 'demo-past-2',
        name: 'Aloo Parantha',
        quantity: 2,
        price: 45,
        subtotal: 90,
        isVeg: true,
        image: '/images/dishes/kitchen-ette-campus__aloo-prantha.webp',
      },
    ],
    subtotal: 210,
    total: 210,
  },
  {
    _id: 'demo-past-5104',
    orderNumber: 'EL-195104',
    tokenPin: '5104',
    status: 'COMPLETED',
    orderType: 'TAKEAWAY',
    paymentMethod: 'CASH_ON_PICKUP',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 52 * 60 * 60 * 1000).toISOString(),
    shopId: {
      _id: 'chai-sutta-campus',
      name: 'Chai Sutta Bar',
      location: 'Campus Café · Corner Stall',
      foodCourtId: { name: 'Campus Café' },
      image: '/images/kitchens/chai-sutta-campus.webp',
    },
    items: [
      {
        menuItemId: 'demo-past-3',
        name: 'Adrak Kulhad Chai',
        quantity: 2,
        price: 25,
        subtotal: 50,
        isVeg: true,
        image: '/images/dishes/chai-sutta-campus__adrak-chai-kulhad.webp',
      },
      {
        menuItemId: 'demo-past-4',
        name: 'Bun Maska',
        quantity: 1,
        price: 45,
        subtotal: 45,
        isVeg: true,
        image: '/images/dishes/chai-sutta-campus__bun-maska.webp',
      },
    ],
    subtotal: 95,
    total: 95,
  },
];

export const DEFAULT_PARTNER_APPLICATIONS = [
  {
    id: 'ptr-req-101',
    outletName: 'Tandoor Tales Express',
    ownerName: 'Harpreet Singh',
    email: 'harpreet@tandoortales.in',
    phone: '+91 98142 33019',
    partnerType: 'KITCHEN',
    location: 'Apartment Food Courts · Wing C',
    cuisine: 'North Indian, Kulchas & Rolls',
    dailyOrders: '150–300',
    status: 'PENDING',
    submittedAt: '2 hours ago',
    image: '/images/kitchens/soya-chaap-apt.webp',
  },
  {
    id: 'ptr-req-102',
    outletName: 'Campus Brew Lab',
    ownerName: 'Riya Malhotra',
    email: 'riya@campusbrewlab.in',
    phone: '+91 98765 11904',
    partnerType: 'CAFE',
    location: 'Campus Café · Block 32 Plaza',
    cuisine: 'Specialty Coffee, Waffles & Toasts',
    dailyOrders: '80–150',
    status: 'PENDING',
    submittedAt: '5 hours ago',
    image: '/images/kitchens/belgian-waffle-campus.webp',
  },
  {
    id: 'ptr-req-103',
    outletName: 'BH-4 Night Essentials Hub',
    ownerName: 'Kabir Verma',
    email: 'kabir.bh4@campus.edu',
    phone: '+91 97791 44582',
    partnerType: 'MINUTEMAN',
    location: 'Boys Hostel 4 · Ground Lobby',
    cuisine: 'Snacks, Cold Drinks & Daily Essentials',
    dailyOrders: '200+',
    status: 'PENDING',
    submittedAt: 'Yesterday',
    image: '/images/kitchens/hangouts-campus.webp',
  },
];

export const DEFAULT_ACTIVE_PARTNERS = [
  {
    id: 'partner-live-1',
    outletName: 'NesCafe',
    partnerType: 'CAFE',
    location: 'Campus Café · Counter 3',
    cuisine: 'Coffees, Sandwiches & Maggi',
    prepTime: '~8 min',
    rating: '4.9',
    image: '/images/kitchens/nescafe-campus.webp',
  },
  {
    id: 'partner-live-2',
    outletName: 'Kitchen Ette',
    partnerType: 'KITCHEN',
    location: 'Campus Café · Main Quad',
    cuisine: 'Homestyle Thalis & Paranthas',
    prepTime: '~12 min',
    rating: '4.8',
    image: '/images/kitchens/kitchen-ette-campus.webp',
  },
  {
    id: 'partner-live-3',
    outletName: 'Chai Sutta Bar',
    partnerType: 'CAFE',
    location: 'Campus Café · Corner Stall',
    cuisine: 'Kulhad Chai, Bun Maska & Fries',
    prepTime: '~5 min',
    rating: '4.8',
    image: '/images/kitchens/chai-sutta-campus.webp',
  },
  {
    id: 'partner-live-4',
    outletName: 'Oven Express',
    partnerType: 'KITCHEN',
    location: 'Campus Café · East Wing',
    cuisine: 'Stone-Baked Pizzas & Burgers',
    prepTime: '~12 min',
    rating: '4.8',
    image: '/images/kitchens/oven-express-campus.webp',
  },
];
