const u = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=320&h=320`;
const p = (path) => `https://images.pexels.com/photos/${path}?auto=compress&cs=tinysrgb&w=320&h=320&fit=crop`;

// Curated, grouped craving sections. Each `query` maps to dish-matching rules in dishesCache.js
// and `aliases` lets legacy URLs / searches (e.g. ?q=dosa, ?q=thali, ?q=momos) land cleanly here.
export const CRAVINGS = [
  {
    label: 'North Indian',
    query: 'north-indian',
    img: p('8148149/pexels-photo-8148149.jpeg'),
    aliases: ['north indian', 'thali', 'chaap', 'paneer', 'paratha', 'parantha', 'prantha', 'roll', 'rolls', 'kathi roll', 'kulcha', 'naan', 'chole bhature'],
  },
  {
    label: 'South Indian',
    query: 'south-indian',
    img: u('photo-1668236543090-82eba5ee5976'),
    aliases: ['south indian', 'dosa', 'idli', 'uttapam', 'vada', 'upma'],
  },
  {
    label: 'Veg Biryani',
    query: 'veg-biryani',
    vegOnly: true,
    img: p('37303308/pexels-photo-37303308.jpeg'),
    aliases: ['veg biryani', 'biryani', 'biryanis', 'pulao', 'veg pulao'],
  },
  {
    label: 'Chinese',
    query: 'chinese',
    img: u('photo-1585032226651-759b368d7246'),
    aliases: ['noodles', 'noodle', 'momos', 'momo', 'dimsum', 'maggi', 'yippee', 'manchurian', 'fried rice', 'chowmein', 'spring roll'],
  },
  {
    label: 'Pizza',
    query: 'pizza',
    img: u('photo-1513104890138-7c749659a591'),
    aliases: ['pizzas', 'garlic bread', 'calzone'],
  },
  {
    label: 'Burger',
    query: 'burger',
    img: u('photo-1568901346375-23c9450c58cd'),
    aliases: ['burgers'],
  },
  {
    label: 'Tea & Coffee',
    query: 'tea-coffee',
    img: u('photo-1509042239860-f550ce710b93'),
    pos: '50% 65%',
    aliases: ['tea & coffee', 'tea and coffee', 'chai & coffee', 'chai', 'tea', 'coffee', 'cold coffee', 'hot coffee'],
  },
  {
    label: 'Chaat & Snacks',
    query: 'chaat-snacks',
    img: u('photo-1601050690597-df0568f70950'),
    aliases: ['chaat & snacks', 'snacks & chaat', 'chaat', 'samosa', 'snacks', 'fries', 'pasta', 'vada pav', 'nachos'],
  },
  {
    label: 'Shakes & Juices',
    query: 'shakes-juices',
    img: u('photo-1600271886742-f049cd451bba'),
    aliases: ['shakes & juices', 'juice', 'juices', 'shakes', 'shake', 'mojito', 'krusher', 'lassi'],
  },
  {
    label: 'Desserts',
    query: 'desserts',
    img: u('photo-1562376552-0d160a2f238d'),
    aliases: ['dessert', 'waffle', 'waffles', 'ice cream', 'kulfi', 'sundae', 'falooda', 'cake'],
  },
  {
    label: 'Sandwiches',
    query: 'sandwiches',
    img: u('photo-1528735602780-2552fd46c7af'),
    aliases: ['sandwich', 'sub', 'subs', 'salad', 'salads', 'wrap', 'wraps', 'panini'],
  },
];

export const findCraving = (value) => {
  const key = String(value || '').trim().toLowerCase();
  if (!key) return null;
  return (
    CRAVINGS.find(
      (c) =>
        c.query === key ||
        c.label.toLowerCase() === key ||
        (Array.isArray(c.aliases) && c.aliases.includes(key))
    ) || null
  );
};

// Swipeable horizontal rail on phones/tablets so every craving is reachable,
// expanding into a clean single-row grid on wide desktop screens.
const CravingRail = ({ active, onSelect }) => {
  const activeKey = active?.trim().toLowerCase();

  return (
    <section aria-labelledby="craving-rail-title" className="bg-[#F8F7F4] border-b border-[#EFEDE8]">
      <div className="container-wide pt-5 sm:pt-9 pb-4 sm:pb-7">
        <h2
          id="craving-rail-title"
          className="text-[19px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[#222222]"
        >
          What are you craving?
        </h2>

        <ul className="mt-3.5 sm:mt-5 flex overflow-x-auto snap-x snap-mandatory scroll-smooth scrollbar-none -mx-4 px-4 scroll-px-4 sm:-mx-8 sm:px-8 sm:scroll-px-8 lg:mx-0 lg:px-0 lg:scroll-px-0 gap-3 sm:gap-4 pt-1 pb-2 lg:grid lg:grid-cols-11 lg:overflow-visible">
          {CRAVINGS.map((c) => {
            const selected = activeKey === c.query;
            const dimmed = Boolean(activeKey && !selected);
            return (
              <li key={c.query} className="shrink-0 w-[78px] sm:w-[96px] lg:w-auto min-w-0 snap-start flex justify-center">
                <button
                  type="button"
                  onClick={() => onSelect(selected ? '' : c.query)}
                  aria-pressed={selected}
                  className="group flex flex-col items-center gap-2 w-full rounded-2xl py-1 focus-ring"
                >
                  <span
                    className={`relative block w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] xl:w-[104px] xl:h-[104px] rounded-full transition-all duration-200 ease-out ${
                      selected
                        ? 'p-[3px] sm:p-[3.5px] bg-[#E23744] shadow-[0_2px_8px_rgba(34,34,34,0.12)]'
                        : 'p-[3px] sm:p-[3.5px] bg-white shadow-[0_1px_4px_rgba(34,34,34,0.1)] group-hover:shadow-[0_4px_12px_rgba(34,34,34,0.14)]'
                    }`}
                  >
                    <span
                      className={`block w-full h-full rounded-full transition-[padding] duration-200 ${
                        selected ? 'p-[2.5px] sm:p-[3px] bg-white' : 'p-0'
                      }`}
                    >
                      <span className="block w-full h-full rounded-full overflow-hidden bg-[#EFEDE8] ring-1 ring-inset ring-black/[0.04]">
                        <img
                          src={c.img}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          draggable="false"
                          style={c.pos ? { objectPosition: c.pos } : undefined}
                          className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
                            selected
                              ? 'scale-[1.04]'
                              : dimmed
                              ? 'scale-[1.03] opacity-80 group-hover:opacity-100 group-hover:scale-[1.07]'
                              : 'scale-[1.03] group-hover:scale-[1.07]'
                          }`}
                        />
                      </span>
                    </span>
                  </span>
                  <span
                    className={`max-w-full truncate text-[12px] sm:text-[13.5px] leading-tight transition-colors ${
                      selected
                        ? 'font-semibold text-[#E23744]'
                        : dimmed
                        ? 'font-medium text-[#6A6A6A] group-hover:text-[#222222]'
                        : 'font-medium text-[#3F3F3F] group-hover:text-[#222222]'
                    }`}
                  >
                    {c.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default CravingRail;
