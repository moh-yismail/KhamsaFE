'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  Compass,
  Gift,
  Home,
  LayoutDashboard,
  LogOut,
  QrCode,
  ScanLine,
  Settings,
  ShieldCheck,
  Stamp,
  Store,
  Ticket,
  Users,
} from 'lucide-react';
import { Brand, BrandMark } from './Brand';
import { Avatar } from './ui';
import { useSession } from '@/lib/session';
import { isMock } from '@/lib/client';
import { cn } from '@/lib/format';

type Area = 'member' | 'business';

const memberNav = [
  { href: '/me', label: 'Home', icon: Home, exact: true },
  { href: '/me/card', label: 'My card', icon: QrCode },
  { href: '/me/scan', label: 'Scan QR', icon: ScanLine },
  { href: '/businesses', label: 'Discover', icon: Compass },
  { href: '/me/activity', label: 'Activity', icon: Activity },
  { href: '/me/rewards', label: 'Rewards', icon: Gift },
];

const businessNav = [
  { href: '/business', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/business/scan', label: 'Scan', icon: ScanLine },
  { href: '/business/customers', label: 'Members', icon: Users },
  { href: '/business/rewards', label: 'Rewards', icon: Gift },
  { href: '/business/loyalty', label: 'Loyalty', icon: Stamp },
  { href: '/business/redemptions', label: 'Redemptions', icon: Ticket },
  { href: '/business/transactions', label: 'Activity', icon: ArrowLeftRight },
  { href: '/business/settings', label: 'Settings', icon: Settings },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children, area = 'member' }: { children: ReactNode; area?: Area }) {
  const pathname = usePathname();
  const { user, hasBusiness, signOut } = useSession();
  const baseItems = area === 'member' ? memberNav : businessNav;
  const items = user?.roles?.includes('ADMIN')
    ? [...baseItems, { href: '/admin', label: 'Admin', icon: ShieldCheck }]
    : baseItems;
  const isBusiness = area === 'business';

  const signOutAndLeave = () => {
    signOut();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-[258px] shrink-0 border-r border-line/80 bg-cream/60 md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="px-6 pb-5 pt-6">
          <Brand />
          <div className="mt-5 flex items-center gap-2 rounded-full border border-line bg-white/60 px-3 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            <Store className="h-3.5 w-3.5 text-gold" />
            {isBusiness ? 'Business' : 'Member'}
            {isMock && <span className="ml-auto text-gold-deep">demo</span>}
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.88rem] transition-colors',
                  active
                    ? 'bg-ink text-cream'
                    : 'text-ink-soft hover:bg-cream-2 hover:text-ink',
                )}
              >
                <Icon className={cn('h-[1.05rem] w-[1.05rem]', active ? 'text-gold' : 'text-ink-muted')} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-line/80 p-3">
          <Link
            href={isBusiness ? '/me' : '/business'}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.86rem] text-ink-soft transition-colors hover:bg-cream-2 hover:text-ink"
          >
            {isBusiness ? <QrCode className="h-4 w-4 text-gold" /> : <LayoutDashboard className="h-4 w-4 text-gold" />}
            {isBusiness ? 'Member view' : 'Business dashboard'}
            <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-ink-muted" />
          </Link>

          <div className="flex items-center gap-2.5 rounded-xl bg-white/60 px-3 py-2.5">
            <Avatar name={user?.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.82rem] font-medium text-ink">{user?.name ?? 'Khamsa member'}</p>
              <p className="truncate text-[0.68rem] text-ink-muted">{user?.phone}</p>
            </div>
            <button
              type="button"
              onClick={signOutAndLeave}
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-cream-2 hover:text-ink"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/85 backdrop-blur md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Brand />
            <div className="flex items-center gap-2">
              {isMock && <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-gold-deep">demo</span>}
              <Avatar name={user?.name} size="sm" />
              <button
                type="button"
                onClick={signOutAndLeave}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-cream-2 hover:text-ink"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2">
            {items.map((item) => {
              const active = isActive(pathname, item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'whitespace-nowrap rounded-full px-3 py-1.5 text-[0.78rem]',
                    active ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-cream-2',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href={isBusiness ? '/me' : '/business'}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-[0.78rem] text-gold-deep"
            >
              {isBusiness ? 'Member view' : 'Business'}
            </Link>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-10">{children}</main>

        <footer className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pb-8 text-[0.7rem] text-ink-muted md:px-8">
          <span className="inline-flex items-center gap-2">
            <BrandMark /> Khamsa
          </span>
          <span>{isBusiness && hasBusiness ? 'Business workspace' : 'Member workspace'}</span>
        </footer>
      </div>
    </div>
  );
}
