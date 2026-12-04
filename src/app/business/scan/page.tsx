'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Coins,
  Gift,
  Search,
  SlidersHorizontal,
  UserSearch,
} from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Field,
  Input,
  buttonClass,
} from '@/components/ui';
import { errorMessage } from '@/lib/data-error';
import { formatPoints, timeAgo } from '@/lib/format';
import type { Membership, Reward } from '@/lib/types';

export default function ScanPage() {
  const { token } = useSession();
  const [value, setValue] = useState('');
  const [looking, setLooking] = useState(false);
  const [member, setMember] = useState<Membership | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const [earnMode, setEarnMode] = useState<'points' | 'amount'>('amount');
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const [posting, setPosting] = useState(false);

  const { data: rewards } = useAsync(
    () => (token ? client.rewards(token) : Promise.resolve(null)),
    [token],
  );
  const activeRewards = (rewards?.items ?? []).filter((reward) => reward.active);

  const lookup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Enter a member code');
      return;
    }
    setLooking(true);
    setError('');
    setNotice(null);
    setMember(null);
    try {
      const result = await client.scan(token, { code: trimmed });
      setMember(result.membership);
      setValue('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLooking(false);
    }
  };

  const refreshMember = async (membershipId: string) => {
    if (!token) return;
    try {
      const result = await client.customer(token, membershipId);
      setMember(result.membership);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const applyPoints = async (kind: 'earn' | 'adjust') => {
    if (!token || !member) return;
    const amount = Number(points);
    if (!Number.isFinite(amount) || amount === 0) {
      setError('Enter a point value');
      return;
    }
    if (kind === 'adjust' && !Number.isInteger(amount)) {
      setError('Adjustments must be a whole number');
      return;
    }
    if (kind === 'adjust' && !note.trim()) {
      setError('Add a note for the adjustment');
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
                membershipId: member.id,
                amount,
                note: note.trim() || undefined,
              })
            : await client.earn(token, {
                membershipId: member.id,
                points: Math.round(amount),
                note: note.trim() || undefined,
              })
          : await client.adjust(token, {
              membershipId: member.id,
              points: amount,
              note: note.trim(),
            });
      setMember(result.membership);
      setNotice({
        tone: 'success',
        message:
          kind === 'earn'
            ? `Added ${formatPoints(result.transaction.points)} to ${result.membership.member?.name ?? 'member'}.`
            : `Adjusted by ${result.transaction.points > 0 ? '+' : ''}${result.transaction.points} points.`,
      });
      setPoints('');
      setNote('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const redeem = async (reward: Reward) => {
    if (!token || !member) return;
    setPosting(true);
    setError('');
    setNotice(null);
    try {
      const result = await client.providerRedeem(token, member.id, reward.id);
      setMember(result.membership);
      setNotice({
        tone: 'success',
        message: `${reward.title} redeemed for ${member.member?.name ?? 'member'}.`,
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
          Counter
        </p>
        <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
          Look up a member
        </h1>
        <p className="mt-1 max-w-xl text-sm text-ink-muted">
          Enter a customer&apos;s 8-character member code to add points or redeem rewards.
          Visits are recorded when customers scan your printed loyalty QR.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Card>
          <form onSubmit={lookup} className="space-y-4">
            <Field
              label="8-character member code"
              hint="Found on the customer's membership card."
            >
              <Input
                value={value}
                onChange={(event) =>
                  setValue(event.target.value.toUpperCase())
                }
                placeholder="SARAFB01"
                className="font-mono tracking-[0.24em]"
                autoFocus
              />
            </Field>

            {error && <Alert tone="error">{error}</Alert>}

            <Button type="submit" size="lg" className="w-full" loading={looking}>
              <Search className="h-4 w-4" /> Look up member
            </Button>
          </form>

          {member && (
            <div className="mt-5 rounded-2xl border border-green/20 bg-green-soft/50 p-4">
              <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-green">
                <Check className="h-3.5 w-3.5" /> Member found
              </p>
              <div className="mt-2.5 flex items-center gap-3">
                <Avatar name={member.member?.name} size="lg" />
                <div>
                  <p className="font-display text-xl text-ink">
                    {member.member?.name ?? 'Khamsa member'}
                  </p>
                  <p className="font-mono text-[0.72rem] tracking-[0.16em] text-ink-muted">
                    {member.memberCode}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/70 p-3">
                  <p className="text-[0.64rem] uppercase tracking-[0.1em] text-ink-muted">Balance</p>
                  <p className="mt-0.5 font-display text-xl text-ink">{member.points}</p>
                </div>
                <div className="rounded-xl bg-white/70 p-3">
                  <p className="text-[0.64rem] uppercase tracking-[0.1em] text-ink-muted">Lifetime</p>
                  <p className="mt-0.5 font-display text-xl text-ink">{member.lifetimePoints}</p>
                </div>
              </div>
              <p className="mt-2 text-[0.68rem] text-ink-muted">
                Last activity {timeAgo(member.lastActivityAt)}
              </p>
            </div>
          )}

          <div className="mt-5 border-t border-line/70 pt-4">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Try a demo code
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['SARAFB01', 'KHALFB01', 'LAYLBK02'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setValue(code);
                  }}
                  className="rounded-full border border-line bg-cream px-2.5 py-1 font-mono text-[0.68rem] tracking-[0.12em] text-ink-soft hover:border-gold/50 hover:text-ink"
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <div className="space-y-5">
          {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}

          {!member ? (
            <Card className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-soft text-gold-deep">
                <UserSearch className="h-6 w-6" />
              </span>
              <h2 className="mt-4 font-display text-xl text-ink">No member selected</h2>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">
                Look up a member to add points, make an adjustment, or redeem a reward.
              </p>
            </Card>
          ) : (
            <>
              <Card>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl text-ink">Add points</h2>
                    <p className="text-[0.78rem] text-ink-muted">
                      Current balance: {formatPoints(member.points)}.
                    </p>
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

                <div className="grid gap-3 sm:grid-cols-[1fr_1.2fr]">
                  <Field
                    label={earnMode === 'amount' ? 'Purchase amount' : 'Points to add'}
                    hint={
                      earnMode === 'amount'
                        ? `Converted at ${member.business.pointsPerCurrency} pt per ${member.business.currency}.`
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
                  <Field label="Note" hint="Optional for earning, required for adjustments.">
                    <Input
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="Flat white + croissant"
                    />
                  </Field>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(earnMode === 'amount' ? [15, 25, 45, 80] : [10, 25, 50, 100]).map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setPoints(String(amount))}
                      className="rounded-full border border-line bg-cream px-2.5 py-1 text-[0.72rem] text-ink-soft hover:border-gold/50 hover:text-ink"
                    >
                      {earnMode === 'amount' ? `${amount} ${member.business.currency}` : `+${amount}`}
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    onClick={() => void applyPoints('earn')}
                    loading={posting}
                    disabled={!points}
                  >
                    <Coins className="h-4 w-4" /> Add points
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void applyPoints('adjust')}
                    loading={posting}
                    disabled={!points}
                  >
                    <SlidersHorizontal className="h-4 w-4" /> Adjust
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => void refreshMember(member.id)}
                    loading={posting}
                  >
                    Refresh
                  </Button>
                </div>
              </Card>

              <Card>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl text-ink">Redeem now</h2>
                    <p className="text-[0.78rem] text-ink-muted">
                      Spends points immediately and marks the reward fulfilled.
                    </p>
                  </div>
                  <Gift className="h-5 w-5 text-gold" />
                </div>

                {activeRewards.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-muted">
                    Publish a reward first.{' '}
                    <Link href="/business/rewards" className="font-medium text-gold-deep underline">
                      Add one
                    </Link>
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeRewards.map((reward) => {
                      const affordable = member.points >= reward.pointsCost;
                      const outOfStock = reward.stock !== null && reward.stock <= 0;
                      return (
                        <div
                          key={reward.id}
                          className="flex items-center gap-3 rounded-xl border border-line bg-cream/50 px-3 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[0.85rem] font-medium text-ink">
                              {reward.title}
                            </p>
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
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/business/customers" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
          Browse members
        </Link>
        <Link href="/business/transactions" className={buttonClass({ variant: 'ghost', size: 'sm' })}>
          View transactions
        </Link>
      </div>
    </div>
  );
}
