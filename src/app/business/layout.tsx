import type { ReactNode } from 'react';
import { BusinessLayout } from '@/components/BusinessLayout';

export default function BusinessRootLayout({ children }: { children: ReactNode }) {
  return <BusinessLayout>{children}</BusinessLayout>;
}
