'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { Check, Gift, Stamp } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Alert, Badge, Button, Card, FullScreenLoader, buttonClass } from '@/components/ui';
import { client } from '@/lib/client';
import { useSession } from '@/lib/session';
import { useAsync } from '@/lib/use-async';
import type { RecordVisitResponse } from '@/lib/types';

export function VisitClient({ businessId, qrToken }: { businessId: string; qrToken: string | null }) {
  const { token, loading: sessionLoading } = useSession();
  const validQr = qrToken !== null && /^[a-zA-Z0-9_-]{16,128}$/.test(qrToken);
  const request = useRef<{ key: string; promise: Promise<RecordVisitResponse> } | null>(null);
  const { data, loading, error, reload } = useAsync(
    token && qrToken && validQr && !sessionLoading
      ? () => {
          const key = `${token}:${businessId}:${qrToken}`;
          // Reuse the request if React replays this effect; the server also enforces daily uniqueness.
          if (request.current?.key !== key) {
            request.current = { key, promise: client.recordVisit(token, businessId, qrToken) };
          }
          return request.current.promise;
        }
      : null,
    [token, sessionLoading, businessId, qrToken],
  );

  if (sessionLoading) return <FullScreenLoader label="Checking your session" />;

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 px-4 py-10">
      <Brand />
      <Card>
        <h1 className="font-display text-2xl text-ink">Your loyalty visit</h1>
        {!validQr ? (
          <div className="mt-4">
            <Alert tone="error">This link is missing a valid QR code. Ask the provider for their current loyalty QR.</Alert>
          </div>
        ) : !token ? (
          <>
            <p className="mt-3 text-sm text-ink-muted">
              Sign in to record today&apos;s visit. You will join this business automatically if
              you are not a member yet. Each customer can record one visit per business per day,
              using Saudi time.
            </p>
            <Link
              href={`/login?visitBusiness=${encodeURIComponent(businessId)}&visitQr=${encodeURIComponent(qrToken ?? '')}`}
              className={buttonClass({ className: 'mt-5 w-full' })}
            >
              Sign in to record my visit
            </Link>
          </>
        ) : loading ? (
          <p className="mt-3 text-sm text-ink-muted">Recording your visit...</p>
        ) : error ? (
          <div className="mt-4 space-y-4">
            <Alert tone="error">{error}</Alert>
            <Button variant="secondary" onClick={() => { request.current = null; reload(); }}>
              Try again
            </Button>
          </div>
        ) : data ? (
          <div className="mt-4 space-y-4">
            <Alert tone="success">
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4" /> Visit recorded at {data.membership.business.name}.
              </span>
            </Alert>
            <p className="flex items-center gap-2 text-sm text-ink-soft">
              <Stamp className="h-4 w-4 text-gold" />
              {data.membership.stampProgress} of {data.membership.stampTarget} visits toward your
              next prize.
            </p>
            {data.claim && (
              <div className="rounded-2xl border border-gold/30 bg-gold-soft/40 p-4">
                <Badge tone="gold"><Gift className="h-4 w-4" /> Visit prize unlocked</Badge>
                <p className="mt-3 font-display text-xl text-ink">
                  {data.membership.business.visitReward}
                </p>
                <p className="mt-2 text-sm text-ink-muted">
                  Your prize is reserved. Show your membership to staff to collect it.
                </p>
              </div>
            )}
            <Link
              href={`/me/card?membership=${encodeURIComponent(data.membership.id)}`}
              className={buttonClass({ className: 'w-full' })}
            >
              View my visits and prizes
            </Link>
            <p className="text-xs text-ink-muted">Your next visit can be recorded tomorrow, after midnight Saudi time.</p>
          </div>
        ) : null}
        <Link href={data ? `/businesses/${encodeURIComponent(data.membership.business.slug)}` : '/businesses'} className="mt-5 block text-sm text-gold-deep hover:underline">
          {data ? 'View business' : 'Browse businesses'}
        </Link>
      </Card>
    </main>
  );
}
