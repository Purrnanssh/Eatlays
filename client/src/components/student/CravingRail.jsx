const u = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=320&h=320`;
const p = (path) => `https://images.pexels.com/photos/${path}?auto=compress&cs=tinysrgb&w=320&h=320&fit=crop`;

// Each `query` is a word that appears in a kitchen's name, description or tags,
// so tapping a circle always narrows the grid to real results.
export const CRAVINGS = [
  { label: 'Dosa', query: 'dosa', img: u('photo-1668236543090-82eba5ee5976') },
  { label: 'Pizza', query: 'pizza', img: u('photo-1513104890138-7c749659a591') },
  { label: 'Thali', query: 'thali', img: p('8148149/pexels-photo-8148149.jpeg') },
  { label: 'Burger', query: 'burger', img: u('photo-1568901346375-23c9450c58cd') },
  { label: 'Momos', query: 'momos', img: p('33670191/pexels-photo-33670191/free-photo-of-artistic-presentation-of-momos-with-sauce.jpeg') },
  { label: 'Rolls', query: 'roll', img: p('29173104/pexels-photo-29173104/free-photo-of-delicious-indian-kathi-rolls-with-chutney.jpeg') },
  { label: 'Chai', query: 'chai', img: p('31141291/pexels-photo-31141291/free-photo-of-classic-indian-chai-on-wooden-table.jpeg'), pos: '50% 75%' },
  { label: 'Coffee', query: 'coffee', img: u('photo-1517701604599-bb29b565090c') },
  { label: 'Noodles', query: 'noodles', img: u('photo-1585032226651-759b368d7246') },
  { label: 'Chaap', query: 'chaap', img: p('3928854/pexels-photo-3928854.png') },
  { label: 'Samosa', query: 'samosa', img: u('photo-1601050690597-df0568f70950') },
  { label: 'Chaat', query: 'chaat', img: u('photo-1606491956689-2ea866880c84') },
  { label: 'Sandwich', query: 'sandwich', img: u('photo-1528735602780-2552fd46c7af') },
  { label: 'Salads', query: 'salad', img: u('photo-1546069901-ba9599a7e63c') },
  { label: 'Juices', query: 'juice', img: u('photo-1600271886742-f049cd451bba') },
  { label: 'Waffles', query: 'waffle', img: u('photo-1562376552-0d160a2f238d') },
  { label: 'Ice Cream', query: 'ice cream', img: u('photo-1501443762994-82bd5dace89a') },
];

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

        <ul className="mt-4 sm:mt-5 grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(118px,1fr))] [grid-template-rows:auto] [grid-auto-rows:0] gap-x-2 sm:gap-x-4 gap-y-0 overflow-hidden pt-1">
          {CRAVINGS.map((c) => {
            const selected = activeKey === c.query;
            return (
              <li key={c.label} className="min-w-0 flex justify-center pb-3">
                <button
                  type="button"
                  onClick={() => onSelect(selected ? '' : c.query)}
                  aria-pressed={selected}
                  className="group flex flex-col items-center gap-2.5 w-full rounded-2xl pt-1 focus-ring"
                >
                  <span
                    className={`relative block w-[72px] h-[72px] sm:w-[108px] sm:h-[108px] rounded-full p-[3px] transition-all duration-300 ${
                      selected
                        ? 'bg-[#E23744]'
                        : 'bg-white shadow-[0_1px_3px_rgba(34,34,34,0.12)]'
                    }`}
                  >
                    <span className="block w-full h-full rounded-full overflow-hidden bg-[#EFEDE8] ring-2 ring-white">
                      <img
                        src={c.img}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable="false"
                        style={c.pos ? { objectPosition: c.pos } : undefined}
                        className="w-full h-full object-cover scale-[1.08] transition-transform duration-500 ease-out group-hover:scale-[1.18]"
                      />
                    </span>
                  </span>
                  <span
                    className={`max-w-full truncate text-[13px] sm:text-[15px] leading-tight transition-colors ${
                      selected ? 'font-semibold text-[#E23744]' : 'font-medium text-[#3F3F3F] group-hover:text-[#222222]'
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
