import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Keeps digits and a leading +; takes only the first number when a source lists several ("a; b").
export function cleanTel(raw: string): string {
  const first = raw.split(/[;,/]/)[0].trim().replace(/^tel:/i, '');
  return (first.startsWith('+') ? '+' : '') + first.replace(/\D/g, '');
}
