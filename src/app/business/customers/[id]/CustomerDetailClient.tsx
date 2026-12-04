'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Coins,
  Gift,
  RotateCw,
  SlidersHorizontal,
  Ticket,
} from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { TransactionRow } from '@/components/TransactionRow';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Skeleton,
  buttonClass,
} from '@/components/ui';
import { errorMessage } from '@/lib/data-error';
import { formatDate, formatPoints, timeAgo } from '@/lib/format';
import type { Membership, Reward } from '@/lib/types';

export function CustomerDetailClient({ membershipId }: { membershipId: string }) {
  const { token } = useSession();
  const [member, setMember] = useState<Membership | null>(null);
  const [earnMode, setEarnMode] = useState<'amount' | 'points'>('amount');
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const { data, loading, error: loadError, reload } = useAsync(
    () => (token ? client.customer(token, membershipId) : Promise.resolve(null)),
    [token, membershipId],
  );

  const current = member ?? data?.membership ?? null;
  const rewards = (data?.rewards ?? []).filter((reward) => reward.active);
  const transactions = data?.transactions ?? [];
  const redemptions = data?.redemptions ?? [];

  const reloadAll = async () => {
    const result = token ? await client.customer(token, membershipId) : null;
    if (result) {
      setMember(result.membership);
      reload();
    }
  };

  const applyPoints = async (kind: 'earn' | 'adjust') => {
    if (!token || !current) return;
    const amount = Number(points);
    if (!Number.isFinite(amount) || amount === 0) {
      setError('Enter a point value');
      return;
    }
    if (kind === 'adjust' && (!Number.isInteger(amount) || !note.trim())) {
      setError('Adjustments need a whole number and a note');
      return;
    }

    setPosting(true);
    setError('');
    setNotice(null);
    try {
      const result =
        kind === 'earn'
          ? earnMode === 'amount'
            ? await client.earn(token, {
                membershipId: current.id,
                amount,
                note: note.trim() || undefined,
              })
            : await client.earn(token, {
                membershipId: current.id,
                points: Math.round(amount),
                note: note.trim() || undefined,
              })
          : await client.adjust(token, {
              membershipId: current.id,
              points: amount,
              note: note.trim(),
            });
      setMember(result.membership);
      setPoints('');
      setNote('');
      setNotice({
        tone: 'success',
        message:
          kind === 'earn'
            ? `Added ${formatPoints(result.transaction.points)}.`
            : `Adjusted by ${result.transaction.points > 0 ? '+' : ''}${result.transaction.points} points.`,
      });
      await reloadAll();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const redeem = async (reward: Reward) => {
    if (!token || !current) return;
    setPosting(true);
    setError('');
    setNotice(null);
    try {
      const result = await client.providerRedeem(token, current.id, reward.id);
      setMember(result.membership);
      setNotice({ tone: 'success', message: `${reward.title} redeemed.` });
      await reloadAll();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const fulfill = async (redemptionId: string) => {
    if (!token) return;
    setPosting(true);
    try {
      await client.fulfill(token, redemptionId);
      setNotice({ tone: 'success', message: 'Redemption marked as fulfilled.' });
      await reloadAll();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-44 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <>
        <Alert tone="error">{loadError ?? 'Member not found'}</Alert>
        <Link href="/business/customers" className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-4' })}>
          <ArrowLeft className="h-4 w-4" /> Back to members
        </Link>
      </>
    );
  }

  const pending = redemptions.filter((redemption) => redemption.status === 'PENDING');

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/business/customers"
          className="mb-2 inline-flex items-center gap-1.5 text-[0.78rem] text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Members
        </Link>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-4">
            <Avatar name={current?.member?.name} size="lg" />
            <div>
              <h1 className="font-display text-[2rem] leading-tight tracking-tight text-ink">
                {current?.member?.name ?? 'Khamsa member'}
              </h1>
              <p className="mt-0.5 text-[0.8rem] text-ink-muted">
                {current?.member?.phone} ·{' '}
                <span className="font-mono tracking-[0.14em]">{current?.memberCode}</span>
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void reloadAll()} loading={posting}>
            <RotateCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </div>
      </div>

      {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-[0.66rem] uppercase tracking-[0.1em] text-ink-muted">Balance</p>
          <p className="mt-1 font-display text-3xl text-ink">{current?.points ?? 0}</p>
          <p className="mt-0.5 text-[0.7rem] text-ink-muted">Available points</p>
        </Card>
        <Card>
          <p className="text-[0.66rem] uppercase tracking-[0.1em] text-ink-muted">Lifetime</p>
          <p className="mt-1 font-display text-3xl text-ink">{current?.lifetimePoints ?? 0}</p>
          <p className="mt-0.5 text-[0.7rem] text-ink-muted">
            Joined {current ? formatDate(current.joinedAt) : '—'}
          </p>
        </Card>
        <Card>
          <p className="text-[0.66rem] uppercase tracking-[0.1em] text-ink-muted">Last activity</p>
          <p className="mt-1 font-display text-3xl text-ink">
            {current ? timeAgo(current.lastActivityAt) : '—'}
          </p>
          <p className="mt-0.5 text-[0.7rem] text-ink-muted">
            {current?.rewardsAvailable ?? 0} rewards within reach
          </p>
        </Card>
      </div>

      {pending.length > 0 && (
        <Card className="border-gold/40 bg-gold-soft/20">
          <div className="flex items-center gap-2 text-gold-deep">
            <Ticket className="h-4 w-4" />
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.12em]">
              Pending redemptions
            </p>
          </div>
          <div className="mt-3 space-y-2">
            {pending.map((redemption) => (
              <div
                key={redemption.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/60 px-3 py-2.5"
              >
                <div>
                  <p className="text-[0.85rem] font-medium text-ink">
                    {redemption.reward?.title ?? 'Reward'}
                  </p>
                  <p className="text-[0.7rem] text-ink-muted">
                    {redemption.pointsSpent} points · {timeAgo(redemption.createdAt)}
                  </p>
                </div>
                <Button size="sm" variant="gold" onClick={() => void fulfill(redemption.id)} loading={posting}>
                  Mark fulfilled
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-ink">Points</h2>
              <p className="text-[0.78rem] text-ink-muted">Add a purchase or make a correction.</p>
            </div>
            <Coins className="h-5 w-5 text-gold" />
          </div>

          <div className="mb-4 inline-flex rounded-full border border-line bg-cream-2 p-1">
            <button
              type="button"
              onClick={() => setEarnMode('amount')}
              className={`rounded-full px-3 py-1 text-[0.76rem] transition-colors ${
                earnMode === 'amount' ? 'bg-ink text-cream' : 'text-ink-soft'
              }`}
            >
              By amount
            </button>
            <button
              type="button"
              onClick={() => setEarnMode('points')}
              className={`rounded-full px-3 py-1 text-[0.76rem] transition-colors ${
                earnMode === 'points' ? 'bg-ink text-cream' : 'text-ink-soft'
              }`}
            >
              By points
            </button>
          </div>

          <div className="space-y-3">
            <Field
              label={earnMode === 'amount' ? 'Purchase amount' : 'Points to add'}
              hint={
                earnMode === 'amount'
                  ? `Converted at ${current?.business.pointsPerCurrency ?? 1} pt per ${
                      current?.business.currency ?? 'SAR'
                    }.`
                  : undefined
              }
            >
              <Input
                type="number"
                min="0"
                step={earnMode === 'amount' ? '0.01' : '1'}
                value={points}
                onChange={(event) => setPoints(event.target.value)}
                placeholder={earnMode === 'amount' ? '45.00' : '25'}
              />
            </Field>
            <Field label="Note" hint="Required for adjustments.">
              <Input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Flat white + croissant"
              />
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => void applyPoints('earn')} loading={posting} disabled={!points}>
              <Coins className="h-4 w-4" /> Add points
            </Button>
            <Button variant="outline" onClick={() => void applyPoints('adjust')} loading={posting} disabled={!points}>
              <SlidersHorizontal className="h-4 w-4" /> Adjust
            </Button>
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-ink">Redeem a reward</h2>
              <p className="text-[0.78rem] text-ink-muted">Deducts points and fulfils immediately.</p>
            </div>
            <Gift className="h-5 w-5 text-gold" />
          </div>

          {rewards.length === 0 ? (
            <EmptyState title="No active rewards" description="Publish a reward to offer it here." />
          ) : (
            <div className="space-y-2">
              {rewards.map((reward) => {
                const affordable = (current?.points ?? 0) >= reward.pointsCost;
                const outOfStock = reward.stock !== null && reward.stock <= 0;
                return (
                  <div
                    key={reward.id}
                    className="flex items-center gap-3 rounded-xl border border-line bg-cream/50 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.85rem] font-medium text-ink">{reward.title}</p>
                      <p className="text-[0.7rem] text-ink-muted">
                        {formatPoints(reward.pointsCost)}
                        {reward.stock !== null ? ` · ${reward.stock} left` : ''}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={affordable && !outOfStock ? 'gold' : 'secondary'}
                      disabled={!affordable || outOfStock || posting}
                      onClick={() => void redeem(reward)}
                    >
                      {outOfStock ? 'Out' : affordable ? 'Redeem' : 'Too few'}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl text-ink">Ledger</h2>
            <p className="text-[0.78rem] text-ink-muted">Every point movement for this member.</p>
          </div>
          <Badge tone="neutral">{transactions.length} entries</Badge>
        </div>
        {transactions.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">No transactions yet.</p>
        ) : (
          <div>
            {transactions.map((transaction, index) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                last={index === transactions.length - 1}
              />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
