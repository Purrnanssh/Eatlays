import { useCallback, useSyncExternalStore } from 'react';

// Tiny per-browser "saved" store (hearts on cards). Every hook instance shares
// one snapshot per namespace, so saving on one card updates the whole page.
const cache = {};
const listeners = new Set();
const EMPTY = [];

const storageKey = (ns) => `eatlays_saved_${ns}`;

const read = (ns) => {
  if (cache[ns]) return cache[ns];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey(ns)) || '[]');
    cache[ns] = Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    cache[ns] = EMPTY;
  }
  return cache[ns];
};

const subscribe = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const useSavedItems = (ns) => {
  const ids = useSyncExternalStore(subscribe, () => read(ns), () => EMPTY);

  const toggle = useCallback(
    (id) => {
      if (!id) return false;
      const current = read(ns);
      const willSave = !current.includes(id);
      const next = willSave ? [...current, id] : current.filter((x) => x !== id);
      cache[ns] = next;
      try {
        window.localStorage.setItem(storageKey(ns), JSON.stringify(next));
      } catch {
        // Saved items are a convenience; ignore storage failures.
      }
      listeners.forEach((l) => l());
      return willSave;
    },
    [ns]
  );

  const isSaved = useCallback((id) => ids.includes(id), [ids]);

  return { ids, isSaved, toggle };
};
