import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  id: string;
  title: string;
  description?: ReactNode;
  /** A control aligned to the right of the title, like "Start new export" in the reference. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A page section: 16px semibold title, muted 14px description, then content. */
export function Section({ id, title, description, action, children, className }: Props) {
  return (
    <section aria-labelledby={id} className={cn('grid gap-4', className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-section font-semibold">
            {title}
          </h2>
          {description && <p className="text-body text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
