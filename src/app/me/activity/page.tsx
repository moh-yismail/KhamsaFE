'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity } from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { TransactionRow } from '@/components/TransactionRow';
import { Alert, Card, EmptyState, Skeleton, buttonClass } from '@/components/ui';
import { cn } from '@/lib/format';
import type { TransactionType } from '@/lib/types';

const filters: Array<{ key: 'ALL' | TransactionType; label: string }> = [
  { key: 'ALL', label: 'Everything' },
  { key: 'EARN', label: 'Earned' },
  { key: 'REDEEM', label: 'Redeemed' },
  { key: 'ADJUST', label: 'Adjustments' },
];

export default function ActivityPage() {
  const { token } = useSession();
  const [filter, setFilter] = useState<'ALL' | TransactionType>('ALL');
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.activity(token, 100) : Promise.resolve(null)),
    [token],
  );

  const items = useMemo(() => {
    if (!data) return [];
    if (filter === 'ALL') return data.items;
    return data.items.filter((transaction) => transaction.type === filter);
  }, [data, filter]);

  const totals = useMemo(() => {
    const earned = (data?.items ?? [])
      .filter((transaction) => transaction.points > 0)
      .reduce((sum, transaction) => sum + transaction.points, 0);
    const spent = (data?.items ?? [])
      .filter((transaction) => transaction.points < 0 && transaction.type === 'REDEEM')
      .reduce((sum, transaction) => sum + Math.abs(transaction.points), 0);
    return { earned, spent };
  }, [data]);

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
          Ledger
        </p>
        <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
          Activity
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {totals.earned} points earned · {totals.spent} points redeemed, all time.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-[0.8rem] transition-colors',
              filter === item.key
                ? 'border-ink bg-ink text-cream'
                : 'border-line bg-white/50 text-ink-soft hover:border-gold/50 hover:text-ink',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <Alert tone="error">
          {error}{' '}
          <button type="button" className="font-semibold underline" onClick={reload}>
            Retry
          </button>
        </Alert>
      )}

      {loading ? (
        <Card>
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="my-3 h-12 w-full" />
          ))}
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-7 w-7" />}
          title="Nothing here yet"
          description={
            filter === 'ALL'
              ? 'Once you earn or redeem points, every movement is recorded here.'
              : 'No transactions of this type. Try another filter.'
          }
          action={
            filter !== 'ALL' ? (
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={buttonClass({ variant: 'secondary', size: 'sm' })}
              >
                Show everything
              </button>
            ) : (
              <Link href="/businesses" className={buttonClass({ size: 'sm' })}>
                Find a business
              </Link>
            )
          }
        />
      ) : (
        <Card>
          {items.map((transaction, index) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              last={index === items.length - 1}
            />
          ))}
        </Card>
      )}
    </div>
  );
}
