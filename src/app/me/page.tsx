'use client';

import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Gift,
  ScanLine,
  Sparkles,
  Ticket,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { MembershipCard } from '@/components/MembershipCard';
import { BusinessCard } from '@/components/BusinessCard';
import { TransactionRow } from '@/components/TransactionRow';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  Skeleton,
  StatCard,
  buttonClass,
} from '@/components/ui';
import { formatNumber } from '@/lib/format';

export default function MemberHomePage() {
  const { token, user } = useSession();
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.home(token) : Promise.resolve(null)),
    [token],
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-56 rounded-3xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert tone="error">
        {error}{' '}
        <button type="button" className="font-semibold underline" onClick={reload}>
          Retry
        </button>
      </Alert>
    );
  }

  if (!data) return null;

  const firstName = (data.user.name ?? 'there').split(' ')[0];
  const memberships = data.memberships;
  const topMembership = memberships[0];

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Member
          </p>
          <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink md:text-[2.6rem]">
            Good to see you, {firstName}.
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            {data.stats.businesses === 0
              ? 'Join your first business to start collecting points.'
              : `${formatNumber(data.stats.points)} points across ${data.stats.businesses} ${
                  data.stats.businesses === 1 ? 'business' : 'businesses'
                }.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/me/scan" className={buttonClass({ size: 'md' })}>
            <ScanLine className="h-4 w-4" /> Scan provider QR
          </Link>
          <Link href="/businesses" className={buttonClass({ variant: 'secondary', size: 'md' })}>
            <Sparkles className="h-4 w-4" /> Find a business
          </Link>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Available points"
          value={formatNumber(data.stats.points)}
          hint="Across all cards"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label="Lifetime points"
          value={formatNumber(data.stats.lifetimePoints)}
          hint="Never expires"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Rewards ready"
          value={data.stats.rewardsAvailable}
          hint="You can redeem now"
          icon={<Gift className="h-4 w-4" />}
        />
        <StatCard
          label="Memberships"
          value={data.stats.businesses}
          hint="Places you belong to"
          icon={<Building2 className="h-4 w-4" />}
        />
      </section>

      {data.pendingRedemptions.length > 0 && (
        <Card className="border-gold/40 bg-gold-soft/20">
          <div className="flex items-center gap-2 text-gold-deep">
            <Ticket className="h-4 w-4" />
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em]">
              Waiting at the counter
            </p>
          </div>
          <div className="mt-3 space-y-2.5">
            {data.pendingRedemptions.map((redemption) => (
              <div key={redemption.id} className="flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">
                    {redemption.reward?.title ?? 'Reward'}
                  </p>
                  <p className="truncate text-[0.72rem] text-ink-muted">
                    {redemption.business?.name} · show your card to collect
                  </p>
                </div>
                <Badge tone="gold">Pending</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-ink">Your cards</h2>
            <p className="text-sm text-ink-muted">One card for every place you belong to.</p>
          </div>
          {memberships.length > 0 && (
            <Link
              href="/me/card"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-gold-deep"
            >
              All cards <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {memberships.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-7 w-7" />}
            title="No cards yet"
            description="Join a business from the directory and your first card appears here instantly."
            action={
              <Link href="/businesses" className={buttonClass({ size: 'sm' })}>
                Browse businesses <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {memberships.slice(0, 4).map((membership) => (
              <MembershipCard
                key={membership.id}
                membership={membership}
                href={`/me/card?membership=${membership.id}`}
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl text-ink">Recent activity</h2>
              <p className="text-[0.78rem] text-ink-muted">Every point, accounted for.</p>
            </div>
            <Link href="/me/activity" className="text-[0.8rem] font-medium text-gold-deep hover:underline">
              View all
            </Link>
          </div>

          {data.activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              Nothing yet. Your first points will show up here.
            </p>
          ) : (
            <div>
              {data.activity.map((transaction, index) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  last={index === data.activity.length - 1}
                />
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          {topMembership && (
            <Card>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-gold-deep">
                Closest reward
              </p>
              <h3 className="mt-1.5 font-display text-xl text-ink">
                {topMembership.nextReward
                  ? topMembership.nextReward.title
                  : 'Every reward unlocked'}
              </h3>
              <p className="mt-1 text-[0.8rem] text-ink-muted">
                {topMembership.business.name}
              </p>
              <Link
                href={`/me/card?membership=${topMembership.id}`}
                className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-4 w-full' })}
              >
                Open card <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          )}

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl text-ink">Places to join</h2>
                <p className="text-[0.78rem] text-ink-muted">Nearby, and worth it.</p>
              </div>
              <Link href="/businesses" className="text-[0.8rem] font-medium text-gold-deep hover:underline">
                All
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {data.businesses.slice(0, 3).map((business) => (
                <Link
                  key={business.id}
                  href={`/businesses/${business.slug}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-cream/50 px-3 py-2.5 transition-colors hover:border-gold/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[0.85rem] font-medium text-ink">{business.name}</p>
                    <p className="text-[0.7rem] text-ink-muted">{business.category}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted" />
                </Link>
              ))}
              {data.businesses.length === 0 && (
                <p className="py-3 text-sm text-ink-muted">You have joined everything in the demo.</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl text-ink">Discover</h2>
            <p className="text-sm text-ink-muted">More places to spend your points.</p>
          </div>
          <Link href="/businesses" className="text-sm font-medium text-gold-deep hover:underline">
            Open directory
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.businesses.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/me/rewards" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
          <Gift className="h-4 w-4" /> All rewards
        </Link>
        <Link href="/me/card" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
          <Wallet className="h-4 w-4" /> My cards
        </Link>
        <Link href="/business" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
          <Building2 className="h-4 w-4" /> Business dashboard
        </Link>
      </div>

      {user?.roles.includes('PROVIDER') && (
        <p className="text-[0.72rem] text-ink-muted">
          Signed in as a business owner — you can still collect points here.
        </p>
      )}
    </div>
  );
}
