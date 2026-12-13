import type * as React from 'react';
import { cn } from '@/lib/utils';

/** Bare input; the border and focus ring live on the wrapper in TextField so affixes sit inside. */
export function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-full w-full min-w-0 bg-transparent px-2.5 text-body tabular-nums outline-none placeholder:text-placeholder disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  );
}
