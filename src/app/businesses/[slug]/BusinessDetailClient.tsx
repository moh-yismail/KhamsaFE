'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Phone, Sparkles, Users } from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import { PublicFooter } from '@/components/PublicFooter';
import { BusinessAvatar, BusinessBanner } from '@/components/BusinessCard';
import { RewardCard } from '@/components/RewardCard';
import { Alert, Badge, Button, Card, EmptyState, Skeleton, buttonClass } from '@/components/ui';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import { errorMessage } from '@/lib/data-error';
import { formatPoints } from '@/lib/format';
import type { Reward } from '@/lib/types';

export function BusinessDetailClient({ slug }: { slug: string }) {
  const { token, user } = useSession();
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.businessDetail(token, slug) : client.publicBusiness(slug)),
    [token, slug],
  );
  const [joining, setJoining] = useState(false);
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const join = async () => {
    if (!token || !data) return;
    setJoining(true);
    setNotice(null);
    try {
      await client.join(token, data.business.id);
      reload();
      setNotice({ tone: 'success', message: 'You are in. Your card is ready.' });
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setJoining(false);
    }
  };

  const redeem = async (reward: Reward) => {
    if (!token || !data?.membership) return;
    setRedeeming(reward.id);
    setNotice(null);
    try {
      await client.redeem(token, data.membership.id, reward.id);
      reload();
      setNotice({
        tone: 'success',
        message: `${reward.title} is reserved. Show this to staff to collect it.`,
      });
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setRedeeming(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <PublicHeader />
        <main className="mx-auto max-w-5xl px-4 py-12 md:px-8">
          <Skeleton className="h-64 rounded-3xl" />
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen">
        <PublicHeader />
        <main className="mx-auto max-w-3xl px-4 py-16 md:px-8">
          <EmptyState
            icon={<Sparkles className="h-7 w-7" />}
            title="We could not find that business"
            description={error ?? 'It may have moved or the link is wrong.'}
            action={
              <Link href="/businesses" className={buttonClass({ size: 'sm' })}>
                Back to the directory
              </Link>
            }
          />
        </main>
        <PublicFooter />
      </div>
    );
  }

  const { business, rewards, membership } = data;

  return (
    <div className="min-h-screen">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
        <Link href="/businesses" className="text-sm text-ink-muted hover:text-ink">
          ← Directory
        </Link>

        <div className="mt-4 grid gap-6 md:grid-cols-[1.15fr_0.85fr]">
          <div>
            <BusinessBanner business={business} className="mb-5 h-48 rounded-3xl" />
            <div className="flex items-start gap-4">
              <BusinessAvatar business={business} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-[2.4rem] leading-none tracking-tight text-ink">
                    {business.name}
                  </h1>
                  <Badge tone="gold">{business.category}</Badge>
                </div>
                {business.description && (
                  <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-ink-muted">
                    {business.description}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[0.8rem] text-ink-muted">
              {business.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-gold" /> {business.address}
                </span>
              )}
              {business.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-gold" /> {business.phone}
                </span>
              )}
              {typeof business.memberCount === 'number' && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-gold" /> {business.memberCount} members
                </span>
              )}
            </div>

            {notice && (
              <div className="mt-6">
                <Alert tone={notice.tone}>{notice.message}</Alert>
              </div>
            )}

            <section className="mt-10">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                    Rewards
                  </p>
                  <h2 className="mt-1 font-display text-2xl text-ink">What your points can do</h2>
                </div>
                <p className="text-[0.75rem] text-ink-muted">
                  {business.pointsPerCurrency} point{Number(business.pointsPerCurrency) === 1 ? '' : 's'} per{' '}
                  {business.currency}
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {rewards.map((reward) => (
                  <RewardCard
                    key={reward.id}
                    reward={reward}
                    points={membership?.points}
                    onRedeem={membership ? redeem : undefined}
                    loading={redeeming === reward.id}
                  />
                ))}
                {rewards.length === 0 && (
                  <div className="sm:col-span-2">
                    <EmptyState title="No rewards yet" description="This business is still setting up its shelf." />
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-4 md:sticky md:top-24 md:self-start">
            <Card className="bg-ink text-cream">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-gold">
                Your membership
              </p>

              {membership ? (
                <>
                  <div className="mt-3 flex items-end justify-between">
                    <p className="font-display text-[2.7rem] leading-none">
                      {membership.points}
                      <span className="ml-1.5 font-sans text-sm text-cream/50">pts</span>
                    </p>
                    <Badge tone="gold">{membership.memberCode}</Badge>
                  </div>
                  <p className="mt-2 text-[0.78rem] text-cream/60">
                    {formatPoints(membership.lifetimePoints)} earned all time ·{' '}
                    {membership.rewardsAvailable} rewards ready
                  </p>
                  <div className="mt-5 grid gap-2">
                    <Link href="/me/card" className={buttonClass({ variant: 'gold', size: 'md', className: 'w-full' })}>
                      Open my card
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/me/rewards"
                      className={buttonClass({
                        variant: 'outline',
                        size: 'sm',
                        className: 'w-full border-cream/25 text-cream hover:bg-cream/10',
                      })}
                    >
                      All my rewards
                    </Link>
                  </div>
                </>
              ) : user ? (
                <>
                  <h2 className="mt-3 font-display text-[1.6rem] leading-tight">
                    Join and start earning at {business.name}.
                  </h2>
                  <p className="mt-2 text-[0.8rem] leading-relaxed text-cream/60">
                    You will get a member code instantly. No card, no app install.
                  </p>
                  <Button
                    variant="gold"
                    className="mt-5 w-full"
                    loading={joining}
                    onClick={() => void join()}
                  >
                    Join {business.name}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <>
                  <h2 className="mt-3 font-display text-[1.6rem] leading-tight">
                    Sign in to join and keep your points.
                  </h2>
                  <p className="mt-2 text-[0.8rem] leading-relaxed text-cream/60">
                    One account works for every business in the directory.
                  </p>
                  <Link
                    href={`/login?business=${encodeURIComponent(business.slug)}`}
                    className={buttonClass({ variant: 'gold', size: 'md', className: 'mt-5 w-full' })}
                  >
                    Sign in
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </>
              )}
            </Card>

            <Card>
              <h3 className="font-display text-lg text-ink">How earning works</h3>
              <ul className="mt-3 space-y-2.5 text-[0.8rem] leading-relaxed text-ink-muted">
                <li>Scan the business&apos;s printed loyalty QR to collect one visit per day.</li>
                <li>The business adds points to your membership.</li>
                <li>Redeem a reward whenever you have enough.</li>
                <li>No expiry date on the points you can see here.</li>
              </ul>
            </Card>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
