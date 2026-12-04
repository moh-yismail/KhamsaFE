'use client';

import { useState } from 'react';
import { Archive, Gift, Pencil, Plus, RotateCcw, X } from 'lucide-react';
import { useSession } from '@/lib/session';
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
  Skeleton,
  Textarea,
} from '@/components/ui';
import { errorMessage } from '@/lib/data-error';
import { formatPoints } from '@/lib/format';
import type { Reward, RewardInput } from '@/lib/types';

const blank = { title: '', description: '', pointsCost: '', stock: '', active: true };

export default function RewardsPage() {
  const { token } = useSession();
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.rewards(token) : Promise.resolve(null)),
    [token],
  );
  const [editing, setEditing] = useState<Reward | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const startCreate = () => {
    setEditing(null);
    setForm(blank);
    setFormError('');
    setOpen(true);
  };

  const startEdit = (reward: Reward) => {
    setEditing(reward);
    setForm({
      title: reward.title,
      description: reward.description ?? '',
      pointsCost: String(reward.pointsCost),
      stock: reward.stock === null ? '' : String(reward.stock),
      active: reward.active,
    });
    setFormError('');
    setOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const pointsCost = Number(form.pointsCost);
    if (!form.title.trim() || !Number.isFinite(pointsCost) || pointsCost <= 0) {
      setFormError('A title and a positive points price are required');
      return;
    }

    const input: RewardInput = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      pointsCost: Math.round(pointsCost),
      stock: form.stock.trim() === '' ? null : Math.max(0, Math.round(Number(form.stock))),
      active: form.active,
    };

    setSaving(true);
    setFormError('');
    try {
      if (editing) await client.updateReward(token, editing.id, input);
      else await client.createReward(token, input);
      setOpen(false);
      setNotice({
        tone: 'success',
        message: editing ? 'Reward updated.' : 'Reward published to members.',
      });
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (reward: Reward) => {
    if (!token) return;
    setNotice(null);
    try {
      if (reward.active) await client.archiveReward(token, reward.id);
      else await client.updateReward(token, reward.id, { active: true });
      reload();
      setNotice({
        tone: 'success',
        message: reward.active ? 'Reward archived.' : 'Reward is live again.',
      });
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    }
  };

  const rewards = data?.items ?? [];
  const active = rewards.filter((reward) => reward.active);
  const archived = rewards.filter((reward) => !reward.active);

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Catalogue
          </p>
          <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">Rewards</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {active.length} live · {archived.length} archived
          </p>
        </div>
        <Button onClick={startCreate}>
          <Plus className="h-4 w-4" /> New reward
        </Button>
      </header>

      {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}
      {error && (
        <Alert tone="error">
          {error}{' '}
          <button type="button" className="font-semibold underline" onClick={reload}>
            Retry
          </button>
        </Alert>
      )}

      {open && (
        <Card className="border-gold/40">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-ink">
                {editing ? 'Edit reward' : 'Publish a new reward'}
              </h2>
              <p className="text-[0.78rem] text-ink-muted">
                Members can redeem this as soon as it is live.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-cream-2 hover:text-ink"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" className="sm:col-span-2">
                <Input
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Free flat white"
                  required
                />
              </Field>
              <Field label="Points cost">
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={form.pointsCost}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, pointsCost: event.target.value }))
                  }
                  placeholder="120"
                  required
                />
              </Field>
              <Field label="Stock" hint="Leave empty for unlimited.">
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(event) => setForm((current) => ({ ...current, stock: event.target.value }))}
                  placeholder="Unlimited"
                />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <Textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Any milk, any size."
                />
              </Field>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                className="h-4 w-4 rounded border-line text-gold focus:ring-gold"
              />
              Publish immediately
            </label>

            {formError && <Alert tone="error">{formError}</Alert>}

            <div className="flex gap-2">
              <Button type="submit" loading={saving}>
                {editing ? 'Save changes' : 'Publish reward'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : rewards.length === 0 ? (
        <EmptyState
          icon={<Gift className="h-7 w-7" />}
          title="No rewards yet"
          description="Publish your first reward so members have something to work toward."
          action={
            <Button size="sm" onClick={startCreate}>
              <Plus className="h-4 w-4" /> New reward
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rewards.map((reward) => (
            <div
              key={reward.id}
              className={`flex flex-col rounded-2xl border p-4 ${
                reward.active ? 'border-line bg-white/65' : 'border-line/70 bg-cream-2/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[0.95rem] font-medium text-ink">{reward.title}</p>
                    <Badge tone={reward.active ? 'green' : 'neutral'}>
                      {reward.active ? 'Live' : 'Archived'}
                    </Badge>
                  </div>
                  {reward.description && (
                    <p className="mt-1 line-clamp-2 text-[0.78rem] leading-relaxed text-ink-muted">
                      {reward.description}
                    </p>
                  )}
                </div>
                <Badge tone="gold">{formatPoints(reward.pointsCost)}</Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.72rem] text-ink-muted">
                <span>{reward.stock === null ? 'Unlimited stock' : `${reward.stock} in stock`}</span>
                <span>·</span>
                <span>{reward.redemptionCount ?? 0} redeemed</span>
              </div>

              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => startEdit(reward)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void toggle(reward)}>
                  {reward.active ? (
                    <>
                      <Archive className="h-3.5 w-3.5" /> Archive
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" /> Reactivate
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
