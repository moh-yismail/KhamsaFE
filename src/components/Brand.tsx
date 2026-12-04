import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/format';

export function BrandMark({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Image
        src="/assets/images/icon.png"
        alt=""
        width={size}
        height={size}
        sizes={`${size}px`}
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export function Brand({
  href = '/',
  className,
  markOnly = false,
}: {
  href?: string;
  className?: string;
  markOnly?: boolean;
}) {
  return (
    <Link href={href} aria-label="Khamsa" className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark size={48} />
      {!markOnly && (
        <span className="font-display text-[1.35rem] leading-none tracking-tight text-ink">Khamsa</span>
      )}
    </Link>
  );
}
