'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, BookOpen, Coffee, Croissant, Dumbbell, MapPin, Sparkles, Store } from 'lucide-react';
import type { Business } from '@/lib/types';
import { Badge } from './ui';
import { cn } from '@/lib/format';

const categoryIcons: Record<string, LucideIcon> = {
  Coffee: Coffee,
  Bakery: Croissant,
  Beauty: Sparkles,
  Fitness: Dumbbell,
  Retail: BookOpen,
};

export function BusinessAvatar({
  business,
  size = 'md',
  className,
}: {
  business: Pick<Business, 'name' | 'category'> & Partial<Pick<Business, 'logoUrl'>>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const Icon = categoryIcons[business.category] ?? Store;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const logoUrl = business.logoUrl;
  const failed = Boolean(logoUrl && failedUrl === logoUrl);
  const sizes = {
    sm: 'h-10 w-10 rounded-xl',
    md: 'h-12 w-12 rounded-2xl',
    lg: 'h-16 w-16 rounded-2xl',
  };
  const iconSizes = { sm: 'h-5 w-5', md: 'h-6 w-6', lg: 'h-8 w-8' };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-gold-soft to-cream-2 text-gold-deep',
        sizes[size],
        className,
      )}
    >
      {failed ? (
        <span role="alert" className="px-1 text-center text-[0.6rem] leading-tight">
          Logo unavailable
        </span>
      ) : logoUrl ? (
        <Image
          src={logoUrl}
          alt={`${business.name} logo`}
          width={64}
          height={64}
          unoptimized
          className="h-full w-full object-contain p-1"
          onError={() => setFailedUrl(logoUrl)}
        />
      ) : (
        <Icon className={iconSizes[size]} aria-label={`${business.name} business icon`} />
      )}
    </span>
  );
}

export function BusinessBanner({
  business,
  className,
}: {
  business: Pick<Business, 'name' | 'bannerUrl'>;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const bannerUrl = business.bannerUrl;
  if (!bannerUrl) return null;
  return (
    <div className={cn('relative overflow-hidden bg-cream-2', className)}>
      {failedUrl === bannerUrl ? (
        <p role="alert" className="flex h-full items-center justify-center px-3 text-center text-xs text-ink-muted">
          Banner image could not load.
        </p>
      ) : (
        <Image
          src={bannerUrl}
          alt={`${business.name} banner`}
          fill
          sizes="(max-width: 768px) 100vw, 600px"
          unoptimized
          className="object-cover"
          onError={() => setFailedUrl(bannerUrl)}
        />
      )}
    </div>
  );
}

export function BusinessCard({ business }: { business: Business }) {
  return (
    <Link
      href={`/businesses/${business.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white/65 p-5 transition-all hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-card"
    >
      <BusinessBanner business={business} className="-mx-5 -mt-5 mb-4 h-32" />
      <div className="flex items-start gap-3">
        <BusinessAvatar business={business} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-display text-[1.18rem] leading-tight text-ink">{business.name}</h3>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-hover:text-gold-deep" />
          </div>
          <p className="mt-0.5 text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-gold-deep">
            {business.category}
          </p>
        </div>
      </div>

      {business.description && (
        <p className="mt-3 line-clamp-2 text-[0.84rem] leading-relaxed text-ink-muted">{business.description}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.72rem] text-ink-muted">
        {business.address && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" /> {business.address}
          </span>
        )}
        {typeof business.memberCount === 'number' && <span>{business.memberCount} members</span>}
        {typeof business.rewardCount === 'number' && <span>{business.rewardCount} rewards</span>}
        {business.joined && <Badge tone="green">Joined</Badge>}
      </div>
    </Link>
  );
}
