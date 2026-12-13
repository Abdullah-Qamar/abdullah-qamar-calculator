import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge must know the custom type sizes from index.css (@theme --text-*). Otherwise it
// reads `text-label` as a colour and drops it when a colour class like `text-destructive` follows.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['label', 'body', 'section', 'title', 'figure'] }],
    },
  },
});

/** Merges Tailwind class names, letting later classes override earlier ones (shadcn helper). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
