'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { AppShell } from './AppShell';
import { FullScreenLoader } from './ui';

export function MemberLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) return <FullScreenLoader label="Opening your card" />;

  return <AppShell area="member">{children}</AppShell>;
}
