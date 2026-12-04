'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, RefreshCw } from 'lucide-react';
import { client } from '@/lib/client';
import { useSession } from '@/lib/session';
import { errorMessage } from '@/lib/data-error';
import { Alert, Button, Card, Skeleton } from './ui';

export function BusinessVisitQr({ businessId, name, slug }: { businessId: string; name: string; slug: string }) {
  const { token } = useSession();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmRefresh, setConfirmRefresh] = useState(false);
  const [refreshed, setRefreshed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    setUrl('');
    setError('');
    client
      .visitQr(token)
      .then(qr => {
        if (qr.businessId !== businessId) throw new Error('The QR belongs to a different business. Reload the page.');
        if (!cancelled) {
          const nextUrl = new URL(`/visit/${encodeURIComponent(businessId)}`, window.location.origin);
          nextUrl.searchParams.set('qr', qr.qrToken);
          setUrl(nextUrl.href);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, businessId, version]);

  const refresh = async () => {
    if (!token) {
      setError('Sign in again to refresh your QR.');
      return;
    }
    setRefreshing(true);
    setUrl('');
    setError('');
    setRefreshed(false);
    try {
      const qr = await client.refreshVisitQr(token);
      if (qr.businessId !== businessId) throw new Error('The QR belongs to a different business. Reload the page.');
      const nextUrl = new URL(`/visit/${encodeURIComponent(businessId)}`, window.location.origin);
      nextUrl.searchParams.set('qr', qr.qrToken);
      setUrl(nextUrl.href);
      setConfirmRefresh(false);
      setRefreshed(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRefreshing(false);
    }
  };

  const download = () => {
    setError('');
    try {
      if (!canvas.current) throw new Error('The QR image is not ready. Please try again.');
      const link = document.createElement('a');
      link.href = canvas.current.toDataURL('image/png');
      link.download = `${slug}-loyalty-qr.png`;
      link.click();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Card>
      <h2 className="font-display text-xl text-ink">Visit loyalty QR</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Print this QR for your counter. Customers scan it with their phone camera or the member Scan QR screen and sign in to
        record a visit at {name}. Each customer can earn one visit per day, using Saudi time. Reaching the visit target
        automatically unlocks the visit prize.
      </p>
      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        {url ? (
          <QRCodeCanvas
            ref={canvas}
            value={url}
            size={1024}
            level="M"
            marginSize={4}
            bgColor="#ffffff"
            fgColor="#17130f"
            title={`Record a visit at ${name}`}
            style={{ width: 224, height: 224 }}
            className="shrink-0 rounded-xl"
          />
        ) : loading || refreshing ? (
          <Skeleton className="h-56 w-56 shrink-0" />
        ) : null}
        <div className="min-w-0 space-y-3">
          <p className="break-all text-xs text-ink-muted">{url}</p>
          <p className="text-xs text-ink-muted">
            Generate this on your public website before printing. A localhost link is only for testing and will not work
            on customers&apos; phones. The QR stays the same when your business name changes, until you refresh it.
          </p>
          <p className="text-xs text-ink-muted">
            Refreshing generates a new QR and immediately disables the old QR, including printed copies. Visits already
            collected are kept, and the daily limit does not reset.
          </p>
          {error && <Alert tone="error">{error}</Alert>}
          {refreshed && <Alert tone="success">New QR generated. Download it and replace any old printed copies.</Alert>}
          {!url && !loading && !refreshing && (
            <Button type="button" variant="secondary" onClick={() => setVersion(current => current + 1)}>
              Retry loading QR
            </Button>
          )}
          <Button type="button" variant="secondary" disabled={!url} onClick={download}>
            <Download className="h-4 w-4" /> Download QR image
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!url || refreshing}
            onClick={() => setConfirmRefresh(true)}
          >
            <RefreshCw className="h-4 w-4" /> Refresh QR code
          </Button>
          {confirmRefresh && (
            <div className="space-y-3 rounded-xl border border-line p-3">
              <p className="text-sm text-ink-soft">
                Replace your QR? Customers will no longer be able to use the old image.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" loading={refreshing} onClick={() => void refresh()}>
                  Confirm refresh
                </Button>
                <Button type="button" variant="ghost" disabled={refreshing} onClick={() => setConfirmRefresh(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
