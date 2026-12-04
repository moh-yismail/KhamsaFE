'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { AppShell } from './AppShell';
import { BusinessSetup } from './BusinessSetup';
import { FullScreenLoader } from './ui';

export function BusinessLayout({ children }: { children: ReactNode }) {
  const { user, loading, hasBusiness } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) return <FullScreenLoader label="Opening your business" />;
  if (!hasBusiness) return <BusinessSetup />;

  return <AppShell area="business">{children}</AppShell>;
}
