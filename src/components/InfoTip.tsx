import { Info } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface Props {
  /** Names what the tip is about, for screen readers: "About Your loan". */
  label: string;
  children: ReactNode;
}

/**
 * An info icon that shows a short explanation. Opens on hover and keyboard focus like a tooltip,
 * and also toggles on click or tap, since touch screens have no hover.
 */
export function InfoTip({ label, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={() => setOpen((o) => !o)}
          className="inline-grid size-6 place-items-center rounded-md text-subtle-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/35"
        >
          <Info className="size-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" align="start">
        {children}
      </TooltipContent>
    </Tooltip>
  );
}
