import { writable } from 'svelte/store';

export type Toast = {
  id: number;
  message: string;
  type?: 'info' | 'success' | 'error' | 'warning';
  duration?: number; // ms
};

const toasts = writable<Toast[]>([]);
let idSeq = 1;

export function showToast(message: string, options?: { type?: Toast['type']; duration?: number }) {
  const id = idSeq++;
  const toast: Toast = { id, message, type: options?.type || 'info', duration: options?.duration ?? 3500 };
  toasts.update((arr) => [...arr, toast]);
  if (toast.duration && toast.duration > 0) {
    setTimeout(() => dismissToast(id), toast.duration);
  }
}

export function dismissToast(id: number) {
  toasts.update((arr) => arr.filter((t) => t.id !== id));
}

export const toastStore = { subscribe: toasts.subscribe };
