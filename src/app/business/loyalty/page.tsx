'use client';

import { useEffect, useState } from 'react';
import {
  Check,
  Dices,
  Plus,
  Save,
  Stamp,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useSession } from '@/lib/session';
import { BusinessVisitQr } from '@/components/BusinessVisitQr';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Select,
  SelectItem,
  Skeleton,
} from '@/components/ui';
import { errorMessage } from '@/lib/data-error';
import { formatNumber } from '@/lib/format';
import type { Business, Reward, StampClaim, WheelPrize, WheelPrizeInput } from '@/lib/types';

interface LoyaltyData {
  business: Business;
  rewards: Reward[];
  prizes: WheelPrize[];
  claims: StampClaim[];
}

const blankPrize = { label: '', points: '0', rewardId: '', weight: '1', active: true };

export default function LoyaltyPage() {
  const { token } = useSession();
  const { data, loading, error, reload } = useAsync<LoyaltyData | null>(async () => {
    if (!token) return null;
    const [business, rewards, prizes, claims] = await Promise.all([
      client.providerBusiness(token),
      client.rewards(token),
      client.wheelPrizes(token),
      client.stampClaims(token),
    ]);
    return {
      business: business.business,
      rewards: rewards.items.filter((reward) => reward.active),
      prizes: prizes.items,
      claims: claims.items,
    };
  }, [token]);

  const [visitTarget, setVisitTarget] = useState('0');
  const [visitReward, setVisitReward] = useState('');
  const [wheelEnabled, setWheelEnabled] = useState(false);
  const [wheelCost, setWheelCost] = useState('0');
  const [programSaving, setProgramSaving] = useState(false);
  const [programError, setProgramError] = useState('');

  const [prizeForm, setPrizeForm] = useState(blankPrize);
  const [prizeSaving, setPrizeSaving] = useState(false);
  const [prizeError, setPrizeError] = useState('');
  const [showPrizeForm, setShowPrizeForm] = useState(false);

  const [busyClaim, setBusyClaim] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!data) return;
    setVisitTarget(String(data.business.visitTarget));
    setVisitReward(data.business.visitReward ?? '');
    setWheelEnabled(data.business.wheelEnabled);
    setWheelCost(String(data.business.wheelCost));
  }, [data]);

  const saveProgram = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const target = Number(visitTarget);
    const cost = Number(wheelCost);
    if (!Number.isFinite(target) || target < 0) {
      setProgramError('Visits required must be zero or more');
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) {
      setProgramError('Spin cost must be zero or more');
      return;
    }

    setProgramSaving(true);
    setProgramError('');
    try {
      await client.updateBusiness(token, {
        visitTarget: Math.round(target),
        visitReward: visitReward.trim() || null,
        wheelEnabled,
        wheelCost: Math.round(cost),
      });
      setNotice({ tone: 'success', message: 'Loyalty program saved.' });
      reload();
    } catch (err) {
      setProgramError(errorMessage(err));
    } finally {
      setProgramSaving(false);
    }
  };

  const createPrize = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (!prizeForm.label.trim()) {
      setPrizeError('Give the prize a label');
      return;
    }
    const points = Number(prizeForm.points);
    const weight = Number(prizeForm.weight);
    if (!Number.isFinite(points) || points < 0) {
      setPrizeError('Bonus points must be zero or more');
      return;
    }
    if (!Number.isFinite(weight) || weight < 1) {
      setPrizeError('Weight must be at least 1');
      return;
    }

    const input: WheelPrizeInput = {
      label: prizeForm.label.trim(),
      points: Math.round(points),
      rewardId: prizeForm.rewardId || null,
      weight: Math.round(weight),
      active: prizeForm.active,
    };

    setPrizeSaving(true);
    setPrizeError('');
    try {
      await client.createWheelPrize(token, input);
      setPrizeForm(blankPrize);
      setShowPrizeForm(false);
      setNotice({ tone: 'success', message: 'Wheel prize added.' });
      reload();
    } catch (err) {
      setPrizeError(errorMessage(err));
    } finally {
      setPrizeSaving(false);
    }
  };

  const togglePrize = async (prize: WheelPrize) => {
    if (!token) return;
    try {
      await client.updateWheelPrize(token, prize.id, { active: !prize.active });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    }
  };

  const removePrize = async (prize: WheelPrize) => {
    if (!token) return;
    try {
      await client.deleteWheelPrize(token, prize.id);
      setNotice({ tone: 'success', message: 'Wheel prize removed.' });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    }
  };

  const fulfill = async (claim: StampClaim) => {
    if (!token) return;
    setBusyClaim(claim.id);
    setNotice(null);
    try {
      await client.fulfillStampClaim(token, claim.id);
      setNotice({ tone: 'success', message: 'Visit reward marked as fulfilled.' });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setBusyClaim(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert tone="error">
        {error ?? 'Loyalty program unavailable.'}{' '}
        <button type="button" className="font-semibold underline" onClick={reload}>
          Retry
        </button>
      </Alert>
    );
  }

  const pendingClaims = data.claims.filter((claim) => claim.status === 'PENDING');

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
          Beyond points
        </p>
        <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">Loyalty</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Reward visits with stamps and let members spin for prizes.
        </p>
      </header>

      {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}

      <BusinessVisitQr businessId={data.business.id} name={data.business.name} slug={data.business.slug} />

      <form onSubmit={saveProgram} className="space-y-4">
        <Card>
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-soft text-gold-deep">
              <Stamp className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl text-ink">Visit stamps</h2>
              <p className="text-[0.78rem] text-ink-muted">
                Customers scan your printed QR to earn one visit per day. The visit prize unlocks automatically.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Visits required" hint="Set to 0 to turn visit rewards off.">
              <Input
                type="number"
                min="0"
                step="1"
                value={visitTarget}
                onChange={(event) => setVisitTarget(event.target.value)}
              />
            </Field>
            <Field label="Free reward" hint="What the member gets when stamps fill up.">
              <Input
                value={visitReward}
                onChange={(event) => setVisitReward(event.target.value)}
                placeholder="Free flat white"
              />
            </Field>
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-soft text-gold-deep">
              <Dices className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl text-ink">Prize wheel</h2>
              <p className="text-[0.78rem] text-ink-muted">
                Members spend points for a weighted chance at bonus points or a free reward.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Spin cost" hint="Points deducted per spin. Use 0 for free spins.">
              <Input
                type="number"
                min="0"
                step="1"
                value={wheelCost}
                onChange={(event) => setWheelCost(event.target.value)}
                disabled={!wheelEnabled}
              />
            </Field>
            <label className="flex items-center gap-2.5 self-end pb-2 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={wheelEnabled}
                onChange={(event) => setWheelEnabled(event.target.checked)}
                className="h-4 w-4 rounded border-line text-gold focus:ring-gold"
              />
              Enable the wheel for members
            </label>
          </div>

          {programError && <Alert tone="error">{programError}</Alert>}

          <div className="mt-4">
            <Button type="submit" loading={programSaving}>
              <Save className="h-4 w-4" /> Save program
            </Button>
          </div>
        </Card>
      </form>

      <Card>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl text-ink">Wheel prizes</h2>
            <p className="text-[0.78rem] text-ink-muted">
              Higher weight means a higher chance. Free rewards need a catalogue reward.
            </p>
          </div>
          <Button size="sm" onClick={() => setShowPrizeForm((open) => !open)}>
            <Plus className="h-4 w-4" /> New prize
          </Button>
        </div>

        {showPrizeForm && (
          <form onSubmit={createPrize} className="mb-5 space-y-4 rounded-2xl border border-gold/30 bg-cream-2/40 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Label" className="sm:col-span-2">
                <Input
                  value={prizeForm.label}
                  onChange={(event) =>
                    setPrizeForm((current) => ({ ...current, label: event.target.value }))
                  }
                  placeholder="Free espresso"
                  required
                />
              </Field>
              <Field label="Bonus points">
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={prizeForm.points}
                  onChange={(event) =>
                    setPrizeForm((current) => ({ ...current, points: event.target.value }))
                  }
                />
              </Field>
              <Field label="Weight" hint="Relative chance of landing on this prize.">
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={prizeForm.weight}
                  onChange={(event) =>
                    setPrizeForm((current) => ({ ...current, weight: event.target.value }))
                  }
                />
              </Field>
              <Field label="Free reward" hint="Optional." className="sm:col-span-2">
                <Select
                  value={prizeForm.rewardId}
                  onValueChange={(value) =>
                    setPrizeForm((current) => ({ ...current, rewardId: value }))
                  }
                >
                  <SelectItem value="">No free reward</SelectItem>
                  {data.rewards.map((reward) => (
                    <SelectItem key={reward.id} value={reward.id}>
                      {reward.title}
                    </SelectItem>
                  ))}
                </Select>
              </Field>
            </div>

            {prizeError && <Alert tone="error">{prizeError}</Alert>}

            <div className="flex gap-2">
              <Button type="submit" loading={prizeSaving}>
                Add prize
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowPrizeForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        {data.prizes.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-7 w-7" />}
            title="No wheel prizes"
            description="Add a few prizes so the wheel has something to land on."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.prizes.map((prize) => (
              <div key={prize.id} className="rounded-2xl border border-line bg-white/65 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[0.95rem] font-medium text-ink">{prize.label}</p>
                      <Badge tone={prize.active ? 'green' : 'neutral'}>
                        {prize.active ? 'Live' : 'Paused'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[0.76rem] text-ink-muted">
                      {prize.points > 0 ? `+${formatNumber(prize.points)} points` : 'No points'}
                      {prize.reward ? ` · ${prize.reward.title}` : ''}
                    </p>
                  </div>
                  <Badge tone="gold">×{prize.weight}</Badge>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => void togglePrize(prize)}>
                    {prize.active ? 'Pause' : 'Activate'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void removePrize(prize)}>
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4">
          <h2 className="font-display text-xl text-ink">Visit rewards to fulfil</h2>
          <p className="text-[0.78rem] text-ink-muted">
            Members who filled their stamp card are waiting for their free reward.
          </p>
        </div>

        {pendingClaims.length === 0 ? (
          <EmptyState
            icon={<Check className="h-7 w-7" />}
            title="All caught up"
            description="No visit rewards are waiting right now."
          />
        ) : (
          <div className="space-y-2">
            {pendingClaims.map((claim) => (
              <div
                key={claim.id}
                className="flex flex-col gap-3 rounded-2xl border border-line bg-white/65 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[0.92rem] font-medium text-ink">
                    {claim.member?.name ?? 'Khamsa member'}
                  </p>
                  <p className="text-[0.76rem] text-ink-muted">
                    {claim.member?.phone} · {data.business.visitReward ?? 'Visit reward'}
                  </p>
                </div>
                <Button
                  size="sm"
                  loading={busyClaim === claim.id}
                  onClick={() => void fulfill(claim)}
                >
                  <Check className="h-3.5 w-3.5" /> Mark fulfilled
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
