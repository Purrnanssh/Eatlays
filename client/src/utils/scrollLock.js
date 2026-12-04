// Locks page scrolling while an overlay is open without shifting the layout.
// Hiding overflow removes the scrollbar (Chromium drops the reserved
// scrollbar-gutter too), so we pad the root by the scrollbar's width.
// The root has `scrollbar-gutter: stable`, so the gutter is always there when
// scrollbars take up space. Measure it with a probe rather than from the root,
// whose width lags a frame behind after a quick unlock/relock (StrictMode).
let locks = 0;
let saved = null;

const scrollbarWidth = () => {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:-9999px;width:100px;height:100px;overflow:scroll;';
  document.body.appendChild(probe);
  const width = probe.offsetWidth - probe.clientWidth;
  probe.remove();
  return width;
};

export const lockScroll = () => {
  const root = document.documentElement;
  if (locks++ === 0) {
    const scrollbar = scrollbarWidth();
    saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    root.style.overflow = 'hidden';
    if (scrollbar > 0) {
      const current = parseFloat(getComputedStyle(root).paddingRight) || 0;
      root.style.paddingRight = `${current + scrollbar}px`;
    }
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0 && saved) {
      root.style.overflow = saved.overflow;
      root.style.paddingRight = saved.paddingRight;
      saved = null;
    }
  };
};
