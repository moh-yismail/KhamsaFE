'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Edit, Plus, Trash2 } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { TransactionRow } from '@/components/TransactionRow';
import {
  Alert,
  Badge,
  Button,
  Card,
  Field,
  FullScreenLoader,
  Input,
  Skeleton,
  StatCard,
  Switch,
  Textarea,
} from '@/components/ui';
import { client } from '@/lib/client';
import { errorMessage } from '@/lib/data-error';
import { formatNumber, formatPoints } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useAsync } from '@/lib/use-async';
import type { Reward } from '@/lib/types';

const blankReward = { title: '', description: '', pointsCost: '', stock: '', active: true };

export function BusinessDetailClient({ businessId }: { businessId: string }) {
  const router = useRouter();
  const { user, token, loading: sessionLoading } = useSession();
  const isAdmin = Boolean(user?.roles.includes('ADMIN'));
  const detail = useAsync(isAdmin && token ? () => client.adminBusiness(token, businessId) : null, [
    isAdmin,
    token,
    businessId,
  ]);
  const rewards = useAsync(
    isAdmin && token
      ? async () => {
          const result = await client.adminRewards(token, businessId);
          return { items: result.items.filter((reward) => reward.businessId === businessId) };
        }
      : null,
    [isAdmin, token, businessId],
  );
  const [program, setProgram] = useState({ visitTarget: '0', visitReward: '', wheelEnabled: false, wheelCost: '0' });
  const [programSaving, setProgramSaving] = useState(false);
  const [programNotice, setProgramNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [rewardForm, setRewardForm] = useState(blankReward);
  const [editing, setEditing] = useState<Reward | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [rewardSaving, setRewardSaving] = useState(false);
  const [rewardError, setRewardError] = useState('');
  const [rewardNotice, setRewardNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!sessionLoading && !isAdmin) router.replace('/');
  }, [sessionLoading, isAdmin, router]);

  useEffect(() => {
    if (!detail.data) return;
    const business = detail.data.business;
    setProgram({
      visitTarget: String(business.visitTarget),
      visitReward: business.visitReward ?? '',
      wheelEnabled: business.wheelEnabled,
      wheelCost: String(business.wheelCost),
    });
  }, [detail.data]);

  const saveProgram = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const visitTarget = Number(program.visitTarget);
    const wheelCost = Number(program.wheelCost);
    if (
      !program.visitTarget.trim() ||
      !Number.isInteger(visitTarget) ||
      visitTarget < 0 ||
      visitTarget > 1000 ||
      !program.wheelCost.trim() ||
      !Number.isInteger(wheelCost) ||
      wheelCost < 0 ||
      wheelCost > 1000000
    ) {
      setProgramNotice({
        tone: 'error',
        message: 'Enter whole numbers: visits from 0 to 1,000 and spin cost from 0 to 1,000,000.',
      });
      return;
    }
    setProgramSaving(true);
    setProgramNotice(null);
    try {
      const input = {
        visitTarget,
        visitReward: program.visitReward.trim() || null,
        wheelEnabled: program.wheelEnabled,
        wheelCost,
      };
      const result = await client.adminBusinessesUpdate(token, businessId, input);
      if (
        result.business.visitTarget !== input.visitTarget ||
        result.business.visitReward !== input.visitReward ||
        result.business.wheelEnabled !== input.wheelEnabled ||
        result.business.wheelCost !== input.wheelCost
      ) {
        throw new Error(
          'The API did not save the loyalty settings. Check that the backend supports admin loyalty updates.',
        );
      }
      setProgramNotice({ tone: 'success', message: 'Loyalty program saved.' });
      detail.reload();
    } catch (error) {
      setProgramNotice({ tone: 'error', message: errorMessage(error) });
    } finally {
      setProgramSaving(false);
    }
  };

  const startReward = (reward?: Reward) => {
    setEditing(reward ?? null);
    setRewardForm(
      reward
        ? {
            title: reward.title,
            description: reward.description ?? '',
            pointsCost: String(reward.pointsCost),
            stock: reward.stock === null ? '' : String(reward.stock),
            active: reward.active,
          }
        : blankReward,
    );
    setRewardError('');
    setRewardOpen(true);
  };

  const saveReward = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const pointsCost = Number(rewardForm.pointsCost);
    const stock = rewardForm.stock.trim() === '' ? null : Number(rewardForm.stock);
    if (
      rewardForm.title.trim().length < 2 ||
      !rewardForm.pointsCost.trim() ||
      !Number.isInteger(pointsCost) ||
      pointsCost < 1 ||
      pointsCost > 1000000 ||
      (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > 1000000))
    ) {
      setRewardError(
        'Enter a title of at least two characters, a whole-number points cost from 1 to 1,000,000, and a valid stock.',
      );
      return;
    }
    setRewardSaving(true);
    setRewardError('');
    try {
      const input = {
        businessId,
        title: rewardForm.title.trim(),
        description: rewardForm.description.trim() || null,
        pointsCost,
        stock,
        active: rewardForm.active,
      };
      if (editing) await client.adminRewardsUpdate(token, editing.id, input);
      else await client.adminRewardsCreate(token, input);
      setRewardOpen(false);
      setRewardNotice({ tone: 'success', message: editing ? 'Reward updated.' : 'Reward added.' });
      rewards.reload();
    } catch (error) {
      setRewardError(errorMessage(error));
    } finally {
      setRewardSaving(false);
    }
  };

  const toggleReward = async (reward: Reward) => {
    if (!token) return;
    try {
      await client.adminRewardsToggle(token, reward.id, !reward.active);
      setRewardNotice({ tone: 'success', message: reward.active ? 'Reward paused.' : 'Reward activated.' });
      rewards.reload();
    } catch (error) {
      setRewardNotice({ tone: 'error', message: errorMessage(error) });
    }
  };

  const deleteReward = async (reward: Reward) => {
    if (
      !token ||
      !window.confirm(
        `Delete ${reward.title}? Its redemption history may also be deleted. This cannot be undone.`,
      )
    ) return;
    try {
      await client.adminRewardsDelete(token, reward.id);
      setRewardNotice({ tone: 'success', message: 'Reward deleted.' });
      rewards.reload();
    } catch (error) {
      setRewardNotice({ tone: 'error', message: errorMessage(error) });
    }
  };

  if (sessionLoading || !isAdmin)
    return <FullScreenLoader label={sessionLoading ? 'Checking your session' : 'Redirecting'} />;

  const business = detail.data?.business;
  const stats = detail.data?.stats;

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 md:px-8 md:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Brand />
            <Badge tone="gold">Admin</Badge>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back to admin
          </Link>
        </header>

        {detail.error && (
          <Alert tone="error">
            {detail.error}{' '}
            <button type="button" className="font-semibold underline" onClick={detail.reload}>
              Retry
            </button>
          </Alert>
        )}
        {!business && detail.loading && <Skeleton className="h-64" />}
        {business && stats && detail.data && (
          <>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-[2.2rem] leading-tight text-ink">{business.name}</h1>
                <Badge tone={business.active ? 'green' : 'red'}>{business.active ? 'Active' : 'Suspended'}</Badge>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                {business.category} · {business.owner?.name ?? 'No owner'}{' '}
                {business.owner?.phone ? `· ${business.owner.phone}` : ''}
              </p>
              {business.description && <p className="mt-2 text-sm text-ink-soft">{business.description}</p>}
              <p className="mt-1 text-sm text-ink-muted">
                {[business.address, business.phone, `${business.pointsPerCurrency} points / ${business.currency}`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Members" value={formatNumber(stats.members)} />
              <StatCard label="Rewards" value={formatNumber(rewards.data?.items.length ?? stats.rewards)} />
              <StatCard label="Points issued" value={formatNumber(stats.pointsIssued)} />
              <StatCard label="Outstanding points" value={formatNumber(stats.outstandingPoints)} />
            </div>

            <Card>
              <h2 className="font-display text-xl text-ink">Loyalty program</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Configure visit stamps and the member prize wheel. Wheel prizes are managed in the business dashboard.
              </p>
              <form onSubmit={saveProgram} className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Visits required" hint="Set to 0 to turn off visit rewards.">
                    <Input
                      type="number"
                      min="0"
                      max="1000"
                      step="1"
                      required
                      value={program.visitTarget}
                      onChange={event => setProgram({ ...program, visitTarget: event.target.value })}
                    />
                  </Field>
                  <Field label="Visit reward">
                    <Input
                      maxLength={120}
                      value={program.visitReward}
                      onChange={event => setProgram({ ...program, visitReward: event.target.value })}
                      placeholder="Free flat white"
                    />
                  </Field>
                  <Field label="Spin cost" hint="Points deducted per spin.">
                    <Input
                      type="number"
                      min="0"
                      max="1000000"
                      step="1"
                      required
                      value={program.wheelCost}
                      onChange={event => setProgram({ ...program, wheelCost: event.target.value })}
                    />
                  </Field>
                  <div className="flex items-end gap-3 pb-3 text-sm text-ink-soft">
                    <Switch
                      checked={program.wheelEnabled}
                      label="Enable prize wheel"
                      onCheckedChange={checked => setProgram({ ...program, wheelEnabled: checked })}
                    />
                    Enable prize wheel
                  </div>
                </div>
                {programNotice && <Alert tone={programNotice.tone}>{programNotice.message}</Alert>}
                <Button type="submit" loading={programSaving}>
                  Save loyalty program
                </Button>
              </form>
            </Card>

            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl text-ink">Rewards</h2>
                  <p className="text-sm text-ink-muted">Manage this business&apos;s rewards.</p>
                </div>
                <Button size="sm" onClick={() => startReward()}>
                  <Plus className="h-4 w-4" /> Add reward
                </Button>
              </div>
              {rewardNotice && (
                <div className="mt-4">
                  <Alert tone={rewardNotice.tone}>{rewardNotice.message}</Alert>
                </div>
              )}
              {rewardOpen && (
                <form onSubmit={saveReward} className="mt-4 space-y-4 rounded-2xl border border-line p-4">
                  <h3 className="font-display text-lg text-ink">{editing ? 'Edit reward' : 'Add reward'}</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Title">
                      <Input
                        required
                        minLength={2}
                        maxLength={80}
                        value={rewardForm.title}
                        onChange={event => setRewardForm({ ...rewardForm, title: event.target.value })}
                      />
                    </Field>
                    <Field label="Points cost">
                      <Input
                        type="number"
                        required
                        min="1"
                        max="1000000"
                        step="1"
                        value={rewardForm.pointsCost}
                        onChange={event => setRewardForm({ ...rewardForm, pointsCost: event.target.value })}
                      />
                    </Field>
                    <Field label="Stock" hint="Leave blank for unlimited.">
                      <Input
                        type="number"
                        min="0"
                        max="1000000"
                        step="1"
                        value={rewardForm.stock}
                        onChange={event => setRewardForm({ ...rewardForm, stock: event.target.value })}
                      />
                    </Field>
                    <div className="flex items-end gap-3 pb-3 text-sm text-ink-soft">
                      <Switch
                        checked={rewardForm.active}
                        label="Reward active"
                        onCheckedChange={checked => setRewardForm({ ...rewardForm, active: checked })}
                      />{' '}
                      Active
                    </div>
                    <Field label="Description" className="sm:col-span-2">
                      <Textarea
                        maxLength={300}
                        value={rewardForm.description}
                        onChange={event => setRewardForm({ ...rewardForm, description: event.target.value })}
                      />
                    </Field>
                  </div>
                  {rewardError && <Alert tone="error">{rewardError}</Alert>}
                  <div className="flex gap-2">
                    <Button type="submit" loading={rewardSaving}>
                      Save reward
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => setRewardOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
              {rewards.error && (
                <div className="mt-4">
                  <Alert tone="error">
                    {rewards.error}{' '}
                    <button type="button" className="font-semibold underline" onClick={rewards.reload}>
                      Retry
                    </button>
                  </Alert>
                </div>
              )}
              {rewards.loading && !rewards.data && <Skeleton className="mt-4 h-32" />}
              {rewards.data && (
                <div className="mt-4 space-y-3">
                  {rewards.data.items.length === 0 && <p className="text-sm text-ink-muted">No rewards yet.</p>}
                  {rewards.data.items.map(reward => (
                    <div key={reward.id} className="rounded-2xl border border-line p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-ink">{reward.title}</p>
                            <Badge tone={reward.active ? 'green' : 'neutral'}>
                              {reward.active ? 'Active' : 'Paused'}
                            </Badge>
                          </div>
                          {reward.description && <p className="mt-1 text-sm text-ink-muted">{reward.description}</p>}
                          <p className="mt-1 text-xs text-ink-muted">
                            {formatPoints(reward.pointsCost)} ·{' '}
                            {reward.stock === null ? 'Unlimited stock' : `${reward.stock} in stock`}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button variant="secondary" size="sm" onClick={() => startReward(reward)}>
                            <Edit className="h-4 w-4" /> Edit
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => void toggleReward(reward)}>
                            {reward.active ? 'Pause' : 'Activate'}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => void deleteReward(reward)}>
                            <Trash2 className="h-4 w-4" /> Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <h2 className="font-display text-xl text-ink">Recent activity</h2>
              {detail.data.recentTransactions.length === 0 ? (
                <p className="mt-3 text-sm text-ink-muted">No activity yet.</p>
              ) : (
                detail.data.recentTransactions.map(transaction => (
                  <TransactionRow key={transaction.id} transaction={transaction} showMember />
                ))
              )}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
