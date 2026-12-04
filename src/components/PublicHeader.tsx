'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Brand } from './Brand';
import { useSession } from '@/lib/session';
import { buttonClass , Avatar } from './ui';

export function PublicHeader() {
  const { user, loading } = useSession();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
        <Brand />
        <nav className="hidden items-center gap-7 text-sm text-ink-soft md:flex">
          <Link href="/businesses" className="transition-colors hover:text-ink">
            Businesses
          </Link>
          <Link href="/#how" className="transition-colors hover:text-ink">
            How it works
          </Link>
          <Link href="/#business" className="transition-colors hover:text-ink">
            For business
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          {loading ? (
            <span className="h-9 w-24 animate-pulse rounded-full bg-sand" />
          ) : user ? (
            <Link href="/me" className={buttonClass({ size: 'sm' })}>
              <Avatar name={user.name} size="sm" className="h-6 w-6 text-[0.6rem]" />
              Open app
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
                Sign in
              </Link>
              <Link href="/login" className={buttonClass({ size: 'sm' })}>
                Try the demo
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
