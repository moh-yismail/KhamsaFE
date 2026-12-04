'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight, Download } from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { TransactionRow } from '@/components/TransactionRow';
import { Alert, Card, EmptyState, Skeleton, StatCard } from '@/components/ui';
import { cn, formatNumber } from '@/lib/format';
import type { TransactionType } from '@/lib/types';

const filters: Array<{ key: 'ALL' | TransactionType; label: string }> = [
  { key: 'ALL', label: 'All activity' },
  { key: 'EARN', label: 'Earned' },
  { key: 'REDEEM', label: 'Redeemed' },
  { key: 'ADJUST', label: 'Adjusted' },
];

export default function TransactionsPage() {
  const { token } = useSession();
  const [filter, setFilter] = useState<'ALL' | TransactionType>('ALL');
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.transactions(token, 200) : Promise.resolve(null)),
    [token],
  );

  const items = useMemo(() => {
    if (!data) return [];
    return filter === 'ALL'
      ? data.items
      : data.items.filter((transaction) => transaction.type === filter);
  }, [data, filter]);

  const totals = useMemo(() => {
    const all = data?.items ?? [];
    return {
      count: all.length,
      issued: all
        .filter((transaction) => transaction.type === 'EARN')
        .reduce((sum, transaction) => sum + transaction.points, 0),
      redeemed: all
        .filter((transaction) => transaction.type === 'REDEEM')
        .reduce((sum, transaction) => sum + Math.abs(transaction.points), 0),
      adjusted: all
        .filter((transaction) => transaction.type === 'ADJUST')
        .reduce((sum, transaction) => sum + transaction.points, 0),
    };
  }, [data]);

  const exportCsv = () => {
    if (!data) return;
    const header = 'date,type,points,balance_after,member,note';
    const rows = data.items.map((transaction) =>
      [
        transaction.createdAt,
        transaction.type,
        transaction.points,
        transaction.balanceAfter,
        `"${transaction.member?.name ?? ''}"`,
        `"${(transaction.note ?? '').replace(/"/g, '""')}"`,
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'khamsa-transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Ledger
          </p>
          <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Every point this business has issued, adjusted, or redeemed.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!data || data.items.length === 0}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white/60 px-4 text-[0.82rem] font-medium text-ink transition-colors hover:border-gold/50 disabled:opacity-40"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </header>

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Entries" value={formatNumber(totals.count)} />
        <StatCard label="Points issued" value={formatNumber(totals.issued)} />
        <StatCard label="Points redeemed" value={formatNumber(totals.redeemed)} />
        <StatCard label="Net adjustments" value={formatNumber(totals.adjusted)} />
      </div>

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
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="my-3 h-12 w-full" />
          ))}
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-7 w-7" />}
          title="No transactions"
          description={
            filter === 'ALL'
              ? 'Scan a member and add points to start the ledger.'
              : 'No entries of this type yet.'
          }
        />
      ) : (
        <Card>
          {items.map((transaction, index) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              showMember
              last={index === items.length - 1}
            />
          ))}
        </Card>
      )}
    </div>
  );
}
