'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Gift, Store } from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { RewardCard } from '@/components/RewardCard';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  Skeleton,
  buttonClass,
} from '@/components/ui';
import { errorMessage } from '@/lib/data-error';
import { formatNumber } from '@/lib/format';
import type { Membership, Reward } from '@/lib/types';

interface Group {
  membership: Membership;
  rewards: Reward[];
}

export default function RewardsPage() {
  const { token } = useSession();
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const { data, loading, error, reload } = useAsync<Group[] | null>(async () => {
    if (!token) return null;
    const memberships = await client.memberships(token);
    const details = await Promise.all(
      memberships.items.map((membership) => client.membership(token, membership.id)),
    );
    return details.map((detail) => ({
      membership: detail.membership,
      rewards: detail.rewards.filter((reward) => reward.active),
    }));
  }, [token]);

  const redeem = async (membership: Membership, reward: Reward) => {
    if (!token) return;
    setRedeeming(reward.id);
    setNotice(null);
    try {
      await client.redeem(token, membership.id, reward.id);
      setNotice({
        tone: 'success',
        message: `${reward.title} reserved at ${membership.business.name}. Show your card to collect it.`,
      });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setRedeeming(null);
    }
  };

  const totalReady = data?.reduce(
    (sum, group) =>
      sum +
      group.rewards.filter(
        (reward) =>
          (reward.stock === null || reward.stock > 0) && reward.pointsCost <= group.membership.points,
      ).length,
    0,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Rewards
          </p>
          <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
            Your reward shelf
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {totalReady ?? 0} rewards ready to redeem right now.
          </p>
        </div>
        <Link href="/businesses" className={buttonClass({ size: 'sm' })}>
          <Store className="h-4 w-4" /> Earn more points
        </Link>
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

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 rounded-3xl" />
          <Skeleton className="h-48 rounded-3xl" />
        </div>
      ) : !data || data.every((group) => group.rewards.length === 0 && group.membership.stampTarget === 0) ? (
        <EmptyState
          icon={<Gift className="h-7 w-7" />}
          title="No rewards on the shelf yet"
          description="Join a business with active rewards and they will show up here."
          action={
            <Link href="/businesses" className={buttonClass({ size: 'sm' })}>
              Browse businesses
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {data
            .filter((group) => group.rewards.length > 0 || group.membership.stampTarget > 0)
            .map((group) => {
              const { membership, rewards } = group;
              const affordable = rewards.filter(
                (reward) =>
                  (reward.stock === null || reward.stock > 0) &&
                  reward.pointsCost <= membership.points,
              ).length;
              return (
                <Card key={membership.id}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-xl text-ink">{membership.business.name}</h2>
                        <Badge tone="neutral">{membership.business.category}</Badge>
                      </div>
                      <p className="mt-0.5 text-[0.78rem] text-ink-muted">
                        {formatNumber(membership.points)} points · {affordable} ready
                      </p>
                      {membership.stampTarget > 0 && (
                        <p className="mt-0.5 text-[0.74rem] text-gold-deep">
                          {membership.stampProgress}/{membership.stampTarget} stamps
                          {membership.stampsAvailable > 0
                            ? ` · ${membership.stampsAvailable} visit reward ready`
                            : ''}
                        </p>
                      )}
                    </div>
                    <Link
                      href={`/me/card?membership=${membership.id}`}
                      className={buttonClass({ variant: 'secondary', size: 'sm' })}
                    >
                      Open card
                    </Link>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {rewards.map((reward) => (
                      <RewardCard
                        key={reward.id}
                        reward={reward}
                        points={membership.points}
                        loading={redeeming === reward.id}
                        onRedeem={(item) => void redeem(membership, item)}
                      />
                    ))}
                  </div>
                </Card>
              );
            })}
        </div>
      )}
    </div>
  );
}
