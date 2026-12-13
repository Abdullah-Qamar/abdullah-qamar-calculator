import type { ReactNode } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { cn } from '@/lib/utils';

interface Props {
  id: string;
  title: string;
  /** Short text after the title, like "(optional)". */
  titleNote?: string;
  /** Explanation shown in a tooltip from the info icon after the title. */
  info?: ReactNode;
  /** A control aligned to the right of the title. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A page section: 16px semibold title with an info tooltip, then content. */
export function Section({ id, title, titleNote, info, action, children, className }: Props) {
  return (
    <section aria-labelledby={id} className={cn('grid gap-4', className)}>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1">
          <h2 id={id} className="text-section font-semibold">
            {title}
            {titleNote && (
              <span className="ml-1.5 text-body font-normal text-subtle-foreground">
                {titleNote}
              </span>
            )}
          </h2>
          {info && <InfoTip label={`About ${title}`}>{info}</InfoTip>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
