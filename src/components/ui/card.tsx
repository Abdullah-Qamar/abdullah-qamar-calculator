import type * as React from 'react';
import { cn } from '@/lib/utils';

/** Flat card: 8px radius and a hairline border, no shadow. */
export function Card({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn('rounded-lg border border-border bg-card text-card-foreground', className)}
      {...props}
    />
  );
}
