import { Suspense } from 'react';
import { FullScreenLoader } from '@/components/ui';
import { CardClient } from './CardClient';

export default function CardPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Loading your card" />}>
      <CardClient />
    </Suspense>
  );
}
