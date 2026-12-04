'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, Store } from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import { PublicFooter } from '@/components/PublicFooter';
import { BusinessCard } from '@/components/BusinessCard';
import { Alert, EmptyState, Skeleton, buttonClass, inputClass } from '@/components/ui';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { cn } from '@/lib/format';

export default function BusinessesPage() {
  const { token } = useSession();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const { data, loading, error, reload } = useAsync(
    () =>
      token
        ? client.discover(token, { search, category })
        : client.publicBusinesses({ search, category }),
    [token, search, category],
  );

  return (
    <div className="min-h-screen">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
        <div className="max-w-2xl">
          <p className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Directory
          </p>
          <h1 className="font-display text-[2.7rem] leading-[1.02] tracking-tight text-ink">
            Find a place worth returning to.
          </h1>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-muted">
            Coffee, pastries, a haircut, a book. Join with your phone and keep every card in one
            place.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, category, or neighbourhood"
              className={cn(inputClass, 'pl-10')}
            />
          </div>
          <Link href="/login" className={buttonClass({ variant: 'outline', size: 'md', className: 'shrink-0' })}>
            Sign in to join
          </Link>
        </div>

        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
          {['All', ...(data?.categories ?? [])].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[0.8rem] transition-colors',
                category === item
                  ? 'border-ink bg-ink text-cream'
                  : 'border-line bg-white/50 text-ink-soft hover:border-gold/50 hover:text-ink',
              )}
            >
              {item}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-6">
            <Alert tone="error">
              {error}{' '}
              <button type="button" onClick={reload} className="font-semibold underline">
                Retry
              </button>
            </Alert>
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-48 rounded-3xl" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <EmptyState
              icon={<Store className="h-7 w-7" />}
              title="No businesses match that"
              description="Try a different search or category."
              action={
                <button
                  type="button"
                  className={buttonClass({ variant: 'secondary', size: 'sm' })}
                  onClick={() => {
                    setSearch('');
                    setCategory('All');
                  }}
                >
                  Clear filters
                </button>
              }
            />
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
