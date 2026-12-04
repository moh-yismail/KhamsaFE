import { cn } from '@/lib/format';

export type Variant = 'primary' | 'gold' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type Size = 'sm' | 'md' | 'lg' | 'icon';

const variantClass: Record<Variant, string> = {
  primary: 'bg-ink text-cream hover:bg-ink-soft',
  gold: 'bg-gold text-ink hover:bg-gold-deep hover:text-cream',
  secondary: 'bg-cream-2 text-ink border border-line hover:bg-sand',
  ghost: 'text-ink hover:bg-cream-2',
  danger: 'bg-red text-white hover:bg-[#8c2f26]',
  outline: 'border border-ink/15 text-ink hover:bg-cream-2',
};

const sizeClass: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[0.82rem]',
  md: 'h-11 px-5 text-[0.9rem]',
  lg: 'h-12 px-6 text-[0.95rem]',
  icon: 'h-9 w-9 p-0',
};

export function buttonClass({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
    variantClass[variant],
    sizeClass[size],
    className,
  );
}
