import { useSyncExternalStore } from 'react';

/* Short messages, newest first. Any part of the page can add one; Toasts.jsx shows them. */
let toasts = [];
let count = 0;
const listeners = new Set();
const set = (next) => {
  toasts = next;
  listeners.forEach((fn) => fn());
};
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const useToasts = () => useSyncExternalStore(subscribe, () => toasts, () => toasts);

export function toast(text, undo) {
  count += 1;
  set([{ id: count, text, undo }, ...toasts].slice(0, 4));
}

export function dropToast(id) {
  set(toasts.map((t) => (t.id === id ? { ...t, gone: true } : t)));
  setTimeout(() => set(toasts.filter((t) => t.id !== id)), 260);
}
