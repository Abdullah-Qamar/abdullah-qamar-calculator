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
  /** Extra control beside the input, for example the term unit dropdown. */
  addon?: ReactNode;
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
  addon,
  className,
}: Props) {
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('grid content-start gap-2', className)} data-disabled={disabled}>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div
          className={cn(
            'flex flex-1 items-center rounded-lg border border-input bg-card shadow-xs transition-[color,box-shadow,border-color]',
            'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/40',
            error &&
              'border-destructive focus-within:border-destructive focus-within:ring-destructive/25',
            disabled && 'opacity-50',
          )}
        >
          {prefix && (
            <span className="pl-3 text-muted-foreground" aria-hidden="true">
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
            className={cn(prefix && 'pl-1.5', suffix && 'pr-1.5')}
          />
          {suffix && (
            <span className="pr-3 text-muted-foreground" aria-hidden="true">
              {suffix}
            </span>
          )}
        </div>
        {addon}
      </div>
      {error && (
        <p
          id={errorId}
          className="flex items-start gap-1.5 text-sm text-destructive motion-safe:animate-in motion-safe:fade-in"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
