import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  /** Shown only once the field has been left at least once (see US-5). */
  error?: string;
  hint?: ReactNode;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  inputMode?: 'decimal' | 'numeric';
  disabled?: boolean;
  /** A control inside the input box, after the value, for example the term unit toggle. */
  trailing?: ReactNode;
  /** Extra text read with the label by screen readers only, for example " in years". */
  srLabelSuffix?: string;
  className?: string;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  placeholder,
  prefix,
  suffix,
  inputMode = 'decimal',
  disabled,
  trailing,
  srLabelSuffix,
  className,
}: Props) {
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('group grid content-start gap-1.5', className)} data-disabled={disabled}>
      <Label htmlFor={id}>
        {label}
        {srLabelSuffix && <span className="sr-only">{srLabelSuffix}</span>}
      </Label>
      <div className="flex gap-2">
        <div
          className={cn(
            'flex h-9 flex-1 items-center rounded-md border border-input bg-card transition-[border-color,box-shadow] sm:h-8',
            'hover:border-placeholder/60 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25 focus-within:hover:border-ring',
            error &&
              'border-destructive hover:border-destructive focus-within:border-destructive focus-within:ring-destructive/20 focus-within:hover:border-destructive',
            disabled && 'bg-muted opacity-60',
          )}
        >
          {prefix && (
            <span className="pl-2.5 text-subtle-foreground" aria-hidden="true">
              {prefix}
            </span>
          )}
          <Input
            id={id}
            inputMode={inputMode}
            autoComplete="off"
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            className={cn(prefix && 'pl-1', suffix && 'pr-1')}
          />
          {suffix && (
            <span className="pr-2.5 text-subtle-foreground" aria-hidden="true">
              {suffix}
            </span>
          )}
          {trailing}
        </div>
      </div>
      {error && (
        <p
          id={errorId}
          className="flex items-start gap-1.5 pl-0.5 text-label text-destructive motion-safe:animate-in motion-safe:fade-in"
        >
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="pl-0.5 text-label text-subtle-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
