import { KitchensIcon, MinuteManIcon } from '../brand/ServiceIcons';

export const SERVICES = [
  { key: 'kitchens', label: 'Kitchens', Icon: KitchensIcon, to: '/student/shops' },
  { key: 'minuteman', label: 'Minute Man', Icon: MinuteManIcon, to: '/minuteman' },
];

export const SEARCH_SCOPES = {
  kitchens: {
    placeholder: 'Search dishes or kitchens',
    suggestions: ['Masala dosa', 'Cold coffee', 'Maggi', 'Pizza', 'Paneer roll'],
  },
  minuteman: {
    placeholder: 'Search snacks and essentials',
    suggestions: ['Maggi', 'Red Bull', "Lay's", 'Milk', 'Oreo'],
  },
};

/** Where a search lands: kitchens and dishes on /student/shops, products on /minuteman. */
export const searchPath = (service, query) => {
  const base = service === 'minuteman' ? '/minuteman' : '/student/shops';
  const q = query.trim();
  return q ? `${base}?q=${encodeURIComponent(q)}` : base;
};
