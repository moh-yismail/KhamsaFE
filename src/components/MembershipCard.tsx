import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { Membership } from '@/lib/types';
import { formatPoints, cn } from '@/lib/format';
import { BusinessAvatar, BusinessBanner } from './BusinessCard';
import { Progress } from './ui';

export function MembershipCard({
  membership,
  href,
  className,
}: {
  membership: Membership;
  href?: string;
  className?: string;
}) {
  const next = membership.nextReward;
  const progress = next ? membership.points : 0;
  const total = next ? next.pointsCost : 1;

  const content = (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl bg-ink p-5 text-cream shadow-card transition-transform group-hover:-translate-y-0.5',
        className,
      )}
    >
      <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-gold/15 blur-2xl" />
      <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-gold/10 blur-2xl" />

      <BusinessBanner business={membership.business} className="-mx-5 -mt-5 mb-4 h-32" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-gold">
              {membership.business.name}
            </p>
            <p className="mt-1 font-display text-[1.35rem] text-cream">{membership.member?.name ?? 'Khamsa member'}</p>
          </div>
          <BusinessAvatar business={membership.business} size="lg" />
        </div>

        <div className="mt-6 flex items-end justify-between">
          <div>
            <p className="text-[0.68rem] uppercase tracking-[0.12em] text-cream/50">Available balance</p>
            <p className="font-display text-[2.5rem] leading-none tracking-tight">
              {membership.points}
              <span className="ml-1.5 text-sm font-sans text-cream/50">pts</span>
            </p>
          </div>
          {href && <ArrowUpRight className="h-5 w-5 text-cream/50" />}
        </div>

        <div className="mt-5">
          {next ? (
            <>
              <div className="mb-1.5 flex items-center justify-between text-[0.7rem] text-cream/60">
                <span>{next.title}</span>
                <span>{formatPoints(next.pointsCost - membership.points)} to go</span>
              </div>
              <Progress value={progress} total={total} className="bg-cream/15" />
            </>
          ) : (
            <p className="text-[0.72rem] text-gold-soft">Every reward is within reach.</p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-cream/10 pt-3 text-[0.68rem] text-cream/50">
          <span className="font-mono tracking-[0.16em]">{membership.memberCode}</span>
          <span>{membership.rewardsAvailable} rewards ready</span>
        </div>
      </div>
    </div>
  );

  if (!href) return content;
  return (
    <Link href={href} className="group block">
      {content}
    </Link>
  );
}
