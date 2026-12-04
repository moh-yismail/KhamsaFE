import type { ReactNode } from 'react';
import { MemberLayout } from '@/components/MemberLayout';

export default function MeLayout({ children }: { children: ReactNode }) {
  return <MemberLayout>{children}</MemberLayout>;
}
