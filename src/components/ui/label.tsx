import { Label as LabelPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '@/lib/utils';

export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'pl-0.5 text-label font-medium text-subtle-foreground select-none group-data-[disabled=true]:opacity-50',
        className,
      )}
      {...props}
    />
  );
}
