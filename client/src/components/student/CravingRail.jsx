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

// One strict row, no scrolling: the grid makes as many equal columns as fit,
// and any circle that would wrap goes into a zero-height row and is clipped.
const CravingRail = ({ active, onSelect }) => {
  const activeKey = active?.trim().toLowerCase();

  return (
    <section aria-labelledby="craving-rail-title" className="bg-[#F8F7F4] border-b border-[#EFEDE8]">
      <div className="container-wide pt-7 sm:pt-9 pb-6 sm:pb-8">
        <h2
          id="craving-rail-title"
          className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[#222222]"
        >
          What are you craving?
        </h2>

        <ul className="mt-4 sm:mt-5 grid grid-cols-[repeat(auto-fill,minmax(82px,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(118px,1fr))] [grid-template-rows:auto] [grid-auto-rows:0] gap-x-2 sm:gap-x-4 gap-y-0 overflow-hidden pt-1.5">
          {CRAVINGS.map((c) => {
            const selected = activeKey === c.query;
            const dimmed = Boolean(activeKey && !selected);
            return (
              <li key={c.query} className="min-w-0 flex justify-center pb-4">
                <button
                  type="button"
                  onClick={() => onSelect(selected ? '' : c.query)}
                  aria-pressed={selected}
                  className="group flex flex-col items-center gap-2.5 w-full rounded-2xl pt-1 focus-ring"
                >
                  <span
                    className={`relative block w-[74px] h-[74px] sm:w-[110px] sm:h-[110px] rounded-full transition-all duration-200 ease-out ${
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
                    className={`max-w-full truncate text-[12.5px] sm:text-[14.5px] leading-tight transition-colors ${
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
