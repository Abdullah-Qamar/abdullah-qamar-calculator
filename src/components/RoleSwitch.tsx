import { ToggleGroup } from 'radix-ui';
import { parseRole, type Role } from '@/lib/role';
import { cn } from '@/lib/utils';

const ROLES: { value: Role; label: string; short: string }[] = [
  { value: 'borrower', label: 'Borrower', short: 'Borrower' },
  { value: 'officer', label: 'Loan officer', short: 'Officer' },
];

interface Props {
  role: Role;
  onChange: (role: Role) => void;
}

/** Segmented control for the role. One option is always selected. */
export function RoleSwitch({ role, onChange }: Props) {
  return (
    <ToggleGroup.Root
      type="single"
      value={role}
      onValueChange={(v) => v && onChange(parseRole(v))}
      aria-label="I am a"
      className="inline-flex h-8 items-center gap-0.5 rounded-md bg-muted p-0.5"
    >
      {ROLES.map(({ value, label, short }) => (
        <ToggleGroup.Item
          key={value}
          value={value}
          aria-label={label}
          className={cn(
            'h-7 rounded-[5px] px-2.5 text-label font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/35',
            'data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--border)]',
          )}
        >
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{label}</span>
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
