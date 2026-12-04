'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  OptionHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TdHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { Loader2 } from 'lucide-react';
import { cn, initials } from '@/lib/format';
import { buttonClass, type Size, type Variant } from './button-styles';

export { buttonClass } from './button-styles';

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  loading = false,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}) {
  return (
    <button className={buttonClass({ variant, size, className })} disabled={loading || props.disabled} {...props}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article';
}) {
  return (
    <Tag className={cn('rounded-3xl border border-line bg-white/70 p-5 shadow-card md:p-6', className)}>
      {children}
    </Tag>
  );
}

type Tone = 'green' | 'gold' | 'ink' | 'red' | 'neutral';

const toneClass: Record<Tone, string> = {
  green: 'bg-green-soft text-green',
  gold: 'bg-gold-soft/70 text-gold-deep',
  ink: 'bg-ink text-cream',
  red: 'bg-red-soft text-red',
  neutral: 'bg-cream-2 text-ink-soft',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.08em]',
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const inputClass =
  'h-11 w-full rounded-xl border border-line bg-white/80 px-3.5 text-[0.92rem] text-ink placeholder:text-ink-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25';

export const textareaClass =
  'min-h-[92px] w-full rounded-xl border border-line bg-white/80 px-3.5 py-3 text-[0.92rem] text-ink placeholder:text-ink-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25';

export const selectClass =
  'h-11 w-full appearance-none rounded-xl border border-line bg-white/80 px-3.5 text-[0.92rem] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(textareaClass, className)} {...props} />;
}

export function Select({
  className,
  children,
  onValueChange,
  onChange,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  onValueChange?: (value: string) => void;
}) {
  return (
    <select
      className={cn(selectClass, className)}
      onChange={(event) => {
        onChange?.(event);
        onValueChange?.(event.target.value);
      }}
      {...props}
    >
      {children}
    </select>
  );
}

export function SelectItem({
  className,
  children,
  ...props
}: OptionHTMLAttributes<HTMLOptionElement>) {
  return (
    <option className={className} {...props}>
      {children}
    </option>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="text-[0.78rem] font-semibold uppercase tracking-[0.09em] text-ink-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">{label}</p>
        {icon && <span className="text-gold">{icon}</span>}
      </div>
      <p className="mt-2 font-display text-[1.8rem] leading-none text-ink">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string | null | undefined;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    sm: 'h-8 w-8 text-[0.68rem]',
    md: 'h-10 w-10 text-[0.78rem]',
    lg: 'h-14 w-14 text-base',
  };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gold-soft font-semibold text-gold-deep',
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Progress({
  value,
  total,
  className,
}: {
  value: number;
  total: number;
  className?: string;
}) {
  const percent = total <= 0 ? 0 : Math.min(100, Math.round((value / total) * 100));
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-sand', className)}>
      <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-white/40 px-6 py-12 text-center">
      {icon && <div className="mb-3 text-gold">{icon}</div>}
      <h3 className="font-display text-xl text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Alert({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'error';
  children: ReactNode;
}) {
  const tones = {
    info: 'border-line bg-cream-2 text-ink-soft',
    success: 'border-green/20 bg-green-soft text-green',
    error: 'border-red/20 bg-red-soft text-red',
  };
  return <div className={cn('rounded-xl border px-3.5 py-2.5 text-sm', tones[tone])}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[2rem] leading-[1.1] tracking-tight text-ink md:text-[2.35rem]">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function FullScreenLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-ink-muted">
      <Loader2 className="h-6 w-6 animate-spin text-gold" />
      <p className="text-sm">{label}…</p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-sand/70', className)} />;
}

/* -------------------------------------------------------------------------- */
/*  Dialog                                                                    */
/* -------------------------------------------------------------------------- */

export function Dialog({
  children,
  open,
  onOpenChange,
  className,
}: {
  children: ReactNode;
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange?.(false);
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4',
        className,
      )}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default bg-ink/45 backdrop-blur-sm"
        onClick={() => onOpenChange?.(false)}
      />
      <div className="relative z-10 my-auto w-full max-w-lg">{children}</div>
    </div>
  );
}

export function DialogContent({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'max-h-[85vh] overflow-y-auto rounded-3xl border border-line bg-cream p-6 shadow-card',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function DialogHeader({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('space-y-1.5', className)}>{children}</div>;
}

export function DialogTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn('font-display text-xl text-ink', className)}>{children}</h2>;
}

export function DialogDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <p className={cn('text-sm leading-relaxed text-ink-muted', className)}>{children}</p>;
}

export function DialogFooter({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mt-5 flex flex-wrap justify-end gap-2', className)}>{children}</div>;
}

/* -------------------------------------------------------------------------- */
/*  Table                                                                     */
/* -------------------------------------------------------------------------- */

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-line bg-white/60">
      <table className={cn('w-full border-collapse text-left', className)}>{children}</table>
    </div>
  );
}

export function TableHeader({ children, className }: { children: ReactNode; className?: string }) {
  return <thead className={cn('bg-cream-2/70 text-ink-muted', className)}>{children}</thead>;
}

export function TableBody({ children, className }: { children: ReactNode; className?: string }) {
  return <tbody className={className}>{children}</tbody>;
}

export function TableRow({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={cn('border-t border-line/70', className)}>{children}</tr>;
}

export function TableCell({
  children,
  className,
  as = 'td',
  ...props
}: {
  children: ReactNode;
  className?: string;
  as?: 'td' | 'th';
} & TdHTMLAttributes<HTMLTableCellElement>) {
  const Tag = as;
  return (
    <Tag
      className={cn(
        'whitespace-nowrap px-4 py-3 text-[0.82rem]',
        as === 'th'
          ? 'text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-muted'
          : 'text-ink-soft',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tabs                                                                      */
/* -------------------------------------------------------------------------- */

interface TabsContextValue {
  value: string;
  setValue: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

export function Tabs({
  defaultValue,
  value: controlledValue,
  onValueChange,
  children,
  className,
}: {
  defaultValue: string;
  value?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
  className?: string;
}) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = controlledValue ?? internalValue;

  const setValue = (next: string) => {
    if (controlledValue === undefined) setInternalValue(next);
    onValueChange?.(next);
  };

  return (
    <TabsContext.Provider value={{ value, setValue }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="tablist"
      className={cn('no-scrollbar flex gap-1 overflow-x-auto border-b border-line', className)}
    >
      {children}
    </div>
  );
}

export function TabsTrigger({
  value,
  children,
  className,
}: {
  value: string;
  children: ReactNode;
  className?: string;
}) {
  const context = useContext(TabsContext);
  const active = context?.value === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={() => context?.setValue(value)}
      className={cn(
        '-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-[0.8rem] font-medium transition-colors',
        active
          ? 'border-gold-deep text-gold-deep'
          : 'border-transparent text-ink-muted hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Switch                                                                    */
/* -------------------------------------------------------------------------- */

export function Switch({
  checked,
  onCheckedChange,
  disabled,
  className,
  label,
}: {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-gold-deep/30 bg-gold' : 'border-line bg-sand',
        className,
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1',
        )}
      />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Toast                                                                     */
/* -------------------------------------------------------------------------- */

export type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

let toastId = 0;
let toastItems: ToastItem[] = [];
const toastListeners = new Set<(items: ToastItem[]) => void>();

function emitToast(items: ToastItem[]) {
  toastItems = items;
  toastListeners.forEach((listener) => listener(items));
}

export function toast({
  title,
  description,
  tone = 'info',
}: {
  title: string;
  description?: string;
  tone?: ToastTone;
}) {
  if (typeof window === 'undefined') return;
  const item: ToastItem = { id: (toastId += 1), title, description, tone };
  emitToast([...toastItems, item]);
  window.setTimeout(() => {
    emitToast(toastItems.filter((entry) => entry.id !== item.id));
  }, 4000);
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    setItems(toastItems);
    toastListeners.add(setItems);
    return () => {
      toastListeners.delete(setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,22rem)] flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            'pointer-events-auto rounded-2xl border px-4 py-3 shadow-card',
            item.tone === 'success' && 'border-green/20 bg-green-soft text-green',
            item.tone === 'error' && 'border-red/20 bg-red-soft text-red',
            item.tone === 'info' && 'border-line bg-cream text-ink',
          )}
        >
          <p className="text-sm font-semibold">{item.title}</p>
          {item.description && <p className="mt-0.5 text-[0.78rem] leading-relaxed opacity-80">{item.description}</p>}
        </div>
      ))}
    </div>
  );
}
