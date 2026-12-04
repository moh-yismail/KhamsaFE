'use client';

import { BusinessAvatar, BusinessBanner } from './BusinessCard';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { Alert, Skeleton } from './ui';

export function DemoCard() {
  const { data, loading, error } = useAsync(() => client.publicBusiness('five-beans-coffee'), []);
  if (loading) return <Skeleton className="mx-auto h-80 w-full max-w-[360px] rounded-3xl" />;
  if (error) return <Alert tone="error">Business card preview: {error}</Alert>;
  if (!data) return null;
  const business = data.business;
  return (
    <div className="relative mx-auto w-full max-w-[360px]">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gold/10 blur-2xl" />
      <div className="relative overflow-hidden rounded-[2rem] bg-ink p-6 text-cream shadow-card">
        <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-gold/20 blur-2xl" />
        <div className="absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-gold/10 blur-2xl" />

        <BusinessBanner business={business} className="-mx-6 -mt-6 mb-4 h-32" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-gold">{business.name}</p>
            <p className="mt-1 font-display text-2xl">Sara Al-Otaibi</p>
          </div>
          <BusinessAvatar business={business} size="lg" />
        </div>

        <div className="relative mt-7 flex items-center justify-between gap-5">
          <div>
            <p className="text-[0.64rem] uppercase tracking-[0.14em] text-cream/50">Balance</p>
            <p className="font-display text-[3.1rem] leading-none tracking-tight">
              420<span className="ml-1.5 font-sans text-sm text-cream/50">pts</span>
            </p>
            <p className="mt-3 text-[0.72rem] text-cream/60">Free flat white · 120 pts</p>
            <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-cream/15">
              <div className="h-full w-full rounded-full bg-gold" />
            </div>
          </div>
        </div>

        <div className="relative mt-7 flex items-center justify-between border-t border-cream/10 pt-3 text-[0.66rem] text-cream/50">
          <span className="font-mono tracking-[0.18em]">SARAFB01</span>
          <span>3 rewards ready</span>
        </div>
      </div>

      <div className="absolute -bottom-7 -left-5 hidden rotate-[-3deg] rounded-2xl border border-line bg-cream px-4 py-3 shadow-card sm:block">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-gold-deep">Just unlocked</p>
        <p className="mt-0.5 text-[0.82rem] font-medium text-ink">Free espresso ☕</p>
      </div>
    </div>
  );
}
