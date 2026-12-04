'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, Users } from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import {
  Alert,
  Avatar,
  Badge,
  Card,
  EmptyState,
  Skeleton,
  buttonClass,
  inputClass,
} from '@/components/ui';
import { cn, formatPoints, timeAgo } from '@/lib/format';

export default function CustomersPage() {
  const { token } = useSession();
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.customers(token, search) : Promise.resolve(null)),
    [token, search],
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Members
          </p>
          <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
            Your members
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {data ? `${data.items.length} member${data.items.length === 1 ? '' : 's'} in total.` : 'Loading…'}
          </p>
        </div>
        <Link href="/business/scan" className={buttonClass({ size: 'md' })}>
          Scan a member
        </Link>
      </header>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, phone, or member code"
          className={cn(inputClass, 'pl-10')}
        />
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
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title={search ? 'No members match that search' : 'No members yet'}
          description={
            search
              ? 'Try a different name, phone number, or member code.'
              : 'Scan a member code and they will appear here automatically.'
          }
          action={
            search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className={buttonClass({ variant: 'secondary', size: 'sm' })}
              >
                Clear search
              </button>
            ) : (
              <Link href="/business/scan" className={buttonClass({ size: 'sm' })}>
                Scan a member
              </Link>
            )
          }
        />
      ) : (
        <Card className="p-0">
          <div className="divide-y divide-line/70">
            {data.items.map((membership) => (
              <Link
                key={membership.id}
                href={`/business/customers/${membership.id}`}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-cream-2/50 md:px-5"
              >
                <Avatar name={membership.member?.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.9rem] font-medium text-ink">
                    {membership.member?.name ?? 'Khamsa member'}
                  </p>
                  <p className="truncate text-[0.72rem] text-ink-muted">
                    {membership.member?.phone} ·{' '}
                    <span className="font-mono tracking-[0.1em]">{membership.memberCode}</span>
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-[0.82rem] font-medium text-ink">
                    {formatPoints(membership.points)}
                  </p>
                  <p className="text-[0.68rem] text-ink-muted">
                    {formatPoints(membership.lifetimePoints)} lifetime
                  </p>
                </div>
                <div className="text-right">
                  <Badge tone={membership.rewardsAvailable > 0 ? 'gold' : 'neutral'}>
                    {membership.rewardsAvailable} ready
                  </Badge>
                  <p className="mt-1 text-[0.66rem] text-ink-muted">
                    {timeAgo(membership.lastActivityAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
