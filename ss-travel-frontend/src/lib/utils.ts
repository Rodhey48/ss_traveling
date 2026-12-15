import { type ClassValue, clsx } from 'clsx';
import type React from 'react';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Mencegah form tersubmit otomatis saat pengguna menekan tombol Enter pada input teks/angka.
 * Tetap mengizinkan Enter pada elemen <textarea> untuk membuat baris baru (multiline).
 */
export function preventEnterSubmit(e: React.KeyboardEvent<HTMLFormElement>) {
  if (e.key === 'Enter') {
    const target = e.target as HTMLElement;
    if (target.tagName === 'TEXTAREA') {
      return;
    }
    e.preventDefault();
  }
}
