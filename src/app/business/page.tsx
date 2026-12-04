'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  Coins,
  Gift,
  QrCode,
  ScanLine,
  Stamp,
  Ticket,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { TransactionRow } from '@/components/TransactionRow';
import { BusinessAvatar } from '@/components/BusinessCard';
import {
  Alert,
  Avatar,
  Badge,
  Card,
  EmptyState,
  Skeleton,
  StatCard,
  buttonClass,
} from '@/components/ui';
import { formatNumber, formatPoints, timeAgo } from '@/lib/format';

export default function BusinessDashboardPage() {
  const { token } = useSession();
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.dashboard(token) : Promise.resolve(null)),
    [token],
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-3xl" />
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

  const { business, stats } = data;

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex items-start gap-3.5">
          <BusinessAvatar business={business} size="lg" />
          <div>
            <p className="mb-1 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
              Business dashboard
            </p>
            <h1 className="font-display text-[2.1rem] leading-tight tracking-tight text-ink md:text-[2.45rem]">
              {business.name}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8rem] text-ink-muted">
              <span>{business.category}</span>
              <span>·</span>
              <span>
                {business.pointsPerCurrency} point{business.pointsPerCurrency === 1 ? '' : 's'} per{' '}
                {business.currency}
              </span>
              <Badge tone="green">Live</Badge>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/business/scan" className={buttonClass({ size: 'md' })}>
            <ScanLine className="h-4 w-4" /> Scan a member
          </Link>
          <Link href="/business/rewards" className={buttonClass({ variant: 'outline', size: 'md' })}>
            <Gift className="h-4 w-4" /> Rewards
          </Link>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Members"
          value={formatNumber(stats.members)}
          hint="Joined your program"
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Points issued"
          value={formatNumber(stats.pointsIssued)}
          hint="All time"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Outstanding"
          value={formatNumber(stats.outstandingPoints)}
          hint="Unredeemed balance"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label="Rewards live"
          value={stats.activeRewards}
          hint={`${stats.pendingRedemptions} pending redemption${
            stats.pendingRedemptions === 1 ? '' : 's'
          }`}
          icon={<Gift className="h-4 w-4" />}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-ink">Recent activity</h2>
              <p className="text-[0.78rem] text-ink-muted">Everything at the counter, in order.</p>
            </div>
            <Link href="/business/transactions" className="text-[0.8rem] font-medium text-gold-deep hover:underline">
              View all
            </Link>
          </div>

          {data.recentTransactions.length === 0 ? (
            <EmptyState
              icon={<Coins className="h-6 w-6" />}
              title="No activity yet"
              description="Scan a member and add points to start the ledger."
              action={
                <Link href="/business/scan" className={buttonClass({ size: 'sm' })}>
                  Scan a member
                </Link>
              }
            />
          ) : (
            <div>
              {data.recentTransactions.map((transaction, index) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  showMember
                  last={index === data.recentTransactions.length - 1}
                />
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-ink">Pending redemptions</h2>
                <p className="text-[0.78rem] text-ink-muted">Members waiting to collect.</p>
              </div>
              <Ticket className="h-5 w-5 text-gold" />
            </div>

            {data.pendingRedemptions.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">
                Nothing waiting. The counter is clear.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {data.pendingRedemptions.map((redemption) => (
                  <div
                    key={redemption.id}
                    className="flex items-center gap-3 rounded-xl border border-line bg-cream/50 px-3 py-2.5"
                  >
                    <Avatar name={redemption.member?.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.84rem] font-medium text-ink">
                        {redemption.member?.name ?? 'Member'}
                      </p>
                      <p className="truncate text-[0.7rem] text-ink-muted">
                        {redemption.reward?.title} · {timeAgo(redemption.createdAt)}
                      </p>
                    </div>
                    <Badge tone="gold">{redemption.pointsSpent} pts</Badge>
                  </div>
                ))}
              </div>
            )}

            <Link
              href="/business/redemptions"
              className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-4 w-full' })}
            >
              Manage redemptions <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-ink">Visit rewards</h2>
                <p className="text-[0.78rem] text-ink-muted">Stamp cards waiting to be honoured.</p>
              </div>
              <Stamp className="h-5 w-5 text-gold" />
            </div>

            {data.pendingStampClaims.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">
                No visit rewards are waiting right now.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {data.pendingStampClaims.map((claim) => (
                  <div
                    key={claim.id}
                    className="flex items-center gap-3 rounded-xl border border-line bg-cream/50 px-3 py-2.5"
                  >
                    <Avatar name={claim.member?.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.84rem] font-medium text-ink">
                        {claim.member?.name ?? 'Member'}
                      </p>
                      <p className="truncate text-[0.7rem] text-ink-muted">
                        {data.business.visitReward ?? 'Free visit reward'} ·{' '}
                        {timeAgo(claim.createdAt)}
                      </p>
                    </div>
                    <Badge tone="gold">Free</Badge>
                  </div>
                ))}
              </div>
            )}

            <Link
              href="/business/loyalty"
              className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-4 w-full' })}
            >
              Manage loyalty <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-ink">Top members</h2>
                <p className="text-[0.78rem] text-ink-muted">By lifetime points.</p>
              </div>
              <Link href="/business/customers" className="text-[0.8rem] font-medium text-gold-deep hover:underline">
                All
              </Link>
            </div>

            {data.topMembers.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">No members yet.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {data.topMembers.map((membership, index) => (
                  <Link
                    key={membership.id}
                    href={`/business/customers/${membership.id}`}
                    className="flex items-center gap-3 rounded-xl px-1 py-1 transition-colors hover:bg-cream-2/60"
                  >
                    <span className="w-4 text-center font-display text-sm text-ink-muted">
                      {index + 1}
                    </span>
                    <Avatar name={membership.member?.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.84rem] font-medium text-ink">
                        {membership.member?.name ?? 'Member'}
                      </p>
                      <p className="font-mono text-[0.66rem] tracking-[0.12em] text-ink-muted">
                        {membership.memberCode}
                      </p>
                    </div>
                    <span className="text-[0.78rem] font-medium text-ink">
                      {formatPoints(membership.lifetimePoints)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            href: '/business/scan',
            icon: QrCode,
            title: 'Scan & earn',
            body: 'Look up a customer by their 8-character member code.',
          },
          {
            href: '/business/rewards',
            icon: Gift,
            title: 'Publish a reward',
            body: 'Set a points price and an optional stock limit.',
          },
          {
            href: '/business/settings',
            icon: Wallet,
            title: 'Business settings',
            body: 'Earn rate, contact details, and the public page.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-line bg-white/60 p-5 transition-colors hover:border-gold/50"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-gold-deep">
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-ink-muted transition-colors group-hover:text-gold-deep" />
              </div>
              <h3 className="mt-3 font-display text-lg text-ink">{item.title}</h3>
              <p className="mt-1 text-[0.8rem] leading-relaxed text-ink-muted">{item.body}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
