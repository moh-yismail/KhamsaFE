'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Clock, Gift, Ticket, X } from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Skeleton,
  buttonClass,
} from '@/components/ui';
import { cn, formatDateTime, formatPoints } from '@/lib/format';
import { errorMessage } from '@/lib/data-error';
import type { RedemptionStatus } from '@/lib/types';

const tabs: Array<{ key: 'ALL' | RedemptionStatus; label: string }> = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'FULFILLED', label: 'Fulfilled' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'ALL', label: 'All' },
];

const tone: Record<RedemptionStatus, 'gold' | 'green' | 'neutral'> = {
  PENDING: 'gold',
  FULFILLED: 'green',
  CANCELLED: 'neutral',
};

export default function RedemptionsPage() {
  const { token } = useSession();
  const [tab, setTab] = useState<'ALL' | RedemptionStatus>('PENDING');
  const [working, setWorking] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const { data, loading, error, reload } = useAsync(
    () => (token ? client.redemptions(token, tab) : Promise.resolve(null)),
    [token, tab],
  );

  const fulfill = async (id: string) => {
    if (!token) return;
    setWorking(id);
    setNotice(null);
    try {
      await client.fulfill(token, id);
      setNotice({ tone: 'success', message: 'Marked as fulfilled.' });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setWorking(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Counter queue
          </p>
          <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
            Redemptions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Members redeem in the app, then collect in person. Mark it fulfilled when handed over.
          </p>
        </div>
        <Link href="/business/rewards" className={buttonClass({ variant: 'outline', size: 'md' })}>
          <Gift className="h-4 w-4" /> Manage rewards
        </Link>
      </header>

      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-[0.8rem] transition-colors',
              tab === item.key
                ? 'border-ink bg-ink text-cream'
                : 'border-line bg-white/50 text-ink-soft hover:border-gold/50 hover:text-ink',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}
      {error && (
        <Alert tone="error">
          {error}{' '}
          <button type="button" className="font-semibold underline" onClick={reload}>
            Retry
          </button>
        </Alert>
      )}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={tab === 'PENDING' ? <Check className="h-7 w-7" /> : <Ticket className="h-7 w-7" />}
          title={tab === 'PENDING' ? 'The counter is clear' : 'Nothing here'}
          description={
            tab === 'PENDING'
              ? 'New redemptions will appear here as members reserve rewards.'
              : 'No redemptions with this status yet.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {data.items.map((redemption) => (
            <Card key={redemption.id} className="flex flex-wrap items-center gap-4 p-4">
              <Avatar name={redemption.member?.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.92rem] font-medium text-ink">
                  {redemption.member?.name ?? 'Khamsa member'}
                </p>
                <p className="truncate text-[0.74rem] text-ink-muted">
                  {redemption.reward?.title ?? 'Reward'} · {formatPoints(redemption.pointsSpent)}
                </p>
              </div>

              <div className="text-right">
                <Badge tone={tone[redemption.status]}>{redemption.status}</Badge>
                <p className="mt-1 flex items-center justify-end gap-1 text-[0.68rem] text-ink-muted">
                  <Clock className="h-3 w-3" /> {formatDateTime(redemption.createdAt)}
                </p>
              </div>

              {redemption.status === 'PENDING' ? (
                <Button
                  size="sm"
                  variant="gold"
                  loading={working === redemption.id}
                  onClick={() => void fulfill(redemption.id)}
                >
                  <Check className="h-3.5 w-3.5" /> Fulfil
                </Button>
              ) : redemption.fulfilledAt ? (
                <p className="text-[0.68rem] text-ink-muted">
                  {formatDateTime(redemption.fulfilledAt)}
                </p>
              ) : (
                <span className="text-[0.68rem] text-ink-muted">
                  <X className="inline h-3 w-3" /> No action
                </span>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
