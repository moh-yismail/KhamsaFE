'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, Gift, RefreshCw, ScanLine, Store } from 'lucide-react';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { RewardCard } from '@/components/RewardCard';
import { BusinessAvatar, BusinessBanner } from '@/components/BusinessCard';
import { StampCard } from '@/components/StampCard';
import { TransactionRow } from '@/components/TransactionRow';
import { WheelCard } from '@/components/WheelCard';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Skeleton,
  buttonClass,
} from '@/components/ui';
import { errorMessage } from '@/lib/data-error';
import { cn, formatDate, formatNumber } from '@/lib/format';
import type { Reward } from '@/lib/types';

export function CardClient() {
  const searchParams = useSearchParams();
  const { token } = useSession();
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('membership'));
  const [joining, setJoining] = useState(false);
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const { data: list, loading, error, reload } = useAsync(
    () => (token ? client.memberships(token) : Promise.resolve(null)),
    [token],
  );

  useEffect(() => {
    if (!list) return;
    const requested = searchParams.get('membership');
    const exists = list.items.some((item) => item.id === selectedId);
    if (requested && !exists) setSelectedId(requested);
    if (!selectedId && list.items.length > 0) setSelectedId(list.items[0].id);
  }, [list, selectedId, searchParams]);

  const activeId =
    list?.items.find((item) => item.id === selectedId)?.id ?? list?.items[0]?.id ?? null;

  const { data: detail, loading: detailLoading, reload: reloadDetail } = useAsync(
    () => (token && activeId ? client.membership(token, activeId) : Promise.resolve(null)),
    [token, activeId],
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Skeleton className="h-[430px] rounded-3xl" />
          <div className="space-y-3">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert tone="error">
        {error}{' '}
        <button type="button" className="font-semibold underline" onClick={reload}>
          Retry
        </button>
      </Alert>
    );
  }

  if (!list || list.items.length === 0) {
    return (
      <EmptyState
        icon={<ScanLine className="h-7 w-7" />}
        title="You do not have a card yet"
        description="Scan a business's printed loyalty QR to join and start collecting visits."
        action={
          <Link href="/businesses" className={buttonClass({ size: 'sm' })}>
            Browse businesses
          </Link>
        }
      />
    );
  }

  const membership = detail?.membership ?? list.items.find((item) => item.id === activeId) ?? list.items[0];
  const rewards = detail?.rewards ?? [];
  const transactions = detail?.transactions ?? [];
  const wheelPrizes = detail?.wheelPrizes ?? [];
  const membershipRewards = rewards.filter(
    (reward) => reward.stock === null || reward.stock > 0,
  );

  const join = async () => {
    if (!token) return;
    setJoining(true);
    setNotice(null);
    try {
      await client.join(token, membership.business.id);
      reload();
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setJoining(false);
    }
  };

  const claim = async () => {
    if (!token) return;
    setClaiming(true);
    setNotice(null);
    try {
      await client.claimStamp(token, membership.id);
      reloadDetail();
      reload();
      setNotice({
        tone: 'success',
        message: `${membership.business.visitReward ?? 'Your visit reward'} claimed. Show this card to staff to collect it.`,
      });
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setClaiming(false);
    }
  };

  const redeem = async (reward: Reward) => {
    if (!token) return;
    setRedeeming(reward.id);
    setNotice(null);
    try {
      await client.redeem(token, membership.id, reward.id);
      reloadDetail();
      reload();
      setNotice({
        tone: 'success',
        message: `${reward.title} reserved. Show this card to staff to collect it.`,
      });
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setRedeeming(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/me"
            className="mb-2 inline-flex items-center gap-1.5 text-[0.78rem] text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
          <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
            My card
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Scan the business&apos;s printed loyalty QR to collect your daily visit. Your visit prize unlocks automatically.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => { reload(); reloadDetail(); }}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {list.items.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {list.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedId(item.id);
                setNotice(null);
              }}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.8rem] transition-colors',
                item.id === membership.id
                  ? 'border-ink bg-ink text-cream'
                  : 'border-line bg-white/60 text-ink-soft hover:border-gold/50',
              )}
            >
              <Store className="h-3.5 w-3.5" />
              {item.business.name}
            </button>
          ))}
        </div>
      )}

      {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[390px_1fr]">
        <div className="space-y-4">
          <Card className="overflow-hidden bg-white/80">
            <BusinessBanner
              business={membership.business}
              className="-mx-5 -mt-5 mb-4 h-32 md:-mx-6 md:-mt-6"
            />
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <BusinessAvatar business={membership.business} size="lg" />
                <div className="min-w-0">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                    {membership.business.name}
                  </p>
                  <h2 className="mt-0.5 font-display text-xl text-ink">
                    {membership.member?.name ?? 'Khamsa member'}
                  </h2>
                </div>
              </div>
              <Badge tone="gold">{membership.memberCode}</Badge>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line/70 pt-4">
              <div>
                <p className="text-[0.66rem] uppercase tracking-[0.1em] text-ink-muted">Balance</p>
                <p className="mt-1 font-display text-2xl leading-none text-ink">
                  {formatNumber(membership.points)}
                </p>
              </div>
              <div>
                <p className="text-[0.66rem] uppercase tracking-[0.1em] text-ink-muted">Lifetime</p>
                <p className="mt-1 font-display text-2xl leading-none text-ink">
                  {formatNumber(membership.lifetimePoints)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[0.7rem] text-ink-muted">
              Member since {formatDate(membership.joinedAt)} · {membership.rewardsAvailable} rewards
              available
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-ink">Current reward</h3>
              {membership.nextReward && (
                <Badge tone="neutral">
                  {membership.nextReward.pointsCost - membership.points} to go
                </Badge>
              )}
            </div>
            {membership.nextReward ? (
              <>
                <p className="mt-2 text-[0.9rem] font-medium text-ink">
                  {membership.nextReward.title}
                </p>
                <p className="mt-0.5 text-[0.76rem] text-ink-muted">
                  {membership.nextReward.description}
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-sand">
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((membership.points / membership.nextReward.pointsCost) * 100),
                      )}%`,
                    }}
                  />
                </div>
              </>
            ) : (
              <p className="mt-2 flex items-center gap-1.5 text-[0.84rem] text-gold-deep">
                <Check className="h-4 w-4" /> You have enough points for every reward.
              </p>
            )}
          </Card>

          <StampCard membership={membership} claiming={claiming} onClaim={() => void claim()} />

          {detail?.stampClaims && detail.stampClaims.length > 0 && (
            <Card>
              <h3 className="font-display text-lg text-ink">Visit prizes</h3>
              <div className="mt-3 space-y-3">
                {detail.stampClaims.map((item) => (
                  <div key={item.id} className="rounded-xl border border-line p-3">
                    <Badge tone={item.status === 'PENDING' ? 'gold' : 'neutral'}>
                      {item.status === 'PENDING' ? 'Ready to collect' : item.status}
                    </Badge>
                    <p className="mt-2 text-sm font-medium text-ink">
                      {membership.business.visitReward ?? 'Visit prize'}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {formatDate(item.createdAt)}
                      {item.status === 'PENDING' ? ' · Show your membership to staff to collect.' : ''}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Link
            href={`/businesses/${membership.business.slug}`}
            className={buttonClass({ variant: 'outline', size: 'sm', className: 'w-full' })}
          >
            <Store className="h-4 w-4" /> View {membership.business.name}
          </Link>
          {!membership.memberCode && (
            <Button onClick={() => void join()} loading={joining} className="w-full">
              Join
            </Button>
          )}
        </div>

        <div className="space-y-6">
          <WheelCard
            token={token ?? ''}
            membership={membership}
            prizes={wheelPrizes}
            onSpun={() => {
              reloadDetail();
              reload();
            }}
          />

          <Card>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-ink">Redeem rewards</h2>
                <p className="text-[0.78rem] text-ink-muted">
                  {membership.points} points available at {membership.business.name}.
                </p>
              </div>
              <Gift className="h-5 w-5 text-gold" />
            </div>

            {detailLoading && !detail ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-32 rounded-2xl" />
                <Skeleton className="h-32 rounded-2xl" />
              </div>
            ) : membershipRewards.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">
                This business has no rewards available right now.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {membershipRewards.map((reward) => (
                  <RewardCard
                    key={reward.id}
                    reward={reward}
                    points={membership.points}
                    onRedeem={(item) => void redeem(item)}
                    loading={redeeming === reward.id}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl text-ink">History</h2>
                <p className="text-[0.78rem] text-ink-muted">Points at this business only.</p>
              </div>
              <Link href="/me/activity" className="text-[0.8rem] font-medium text-gold-deep hover:underline">
                All activity
              </Link>
            </div>

            {transactions.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">No activity yet.</p>
            ) : (
              <div>
                {transactions.slice(0, 8).map((transaction, index) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    last={index === Math.min(transactions.length, 8) - 1}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
