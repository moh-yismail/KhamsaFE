'use client';

import { Check, Gift, PackageX } from 'lucide-react';
import type { Reward } from '@/lib/types';
import { formatPoints , cn } from '@/lib/format';
import { Badge, Button } from './ui';

export function RewardCard({
  reward,
  points,
  onRedeem,
  loading = false,
  provider = false,
  onToggleActive,
}: {
  reward: Reward;
  points?: number;
  onRedeem?: (reward: Reward) => void;
  loading?: boolean;
  provider?: boolean;
  onToggleActive?: (reward: Reward) => void;
}) {
  const affordable = points !== undefined && points >= reward.pointsCost;
  const outOfStock = reward.stock !== null && reward.stock <= 0;

  return (
    <div
      className={cn(
        'flex flex-col rounded-2xl border p-4 transition-colors',
        provider
          ? 'border-line bg-white/60'
          : affordable && !outOfStock
            ? 'border-gold/45 bg-gold-soft/15'
            : 'border-line bg-white/45',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[0.92rem] font-medium text-ink">{reward.title}</p>
          {reward.description && (
            <p className="mt-1 line-clamp-2 text-[0.78rem] leading-relaxed text-ink-muted">
              {reward.description}
            </p>
          )}
        </div>
        <Badge tone={provider ? 'neutral' : affordable ? 'gold' : 'neutral'}>
          {formatPoints(reward.pointsCost)}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[0.7rem] text-ink-muted">
        {reward.stock === null ? (
          <span className="inline-flex items-center gap-1">
            <Gift className="h-3 w-3" /> Always available
          </span>
        ) : reward.stock > 0 ? (
          <span>{reward.stock} left</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-red">
            <PackageX className="h-3 w-3" /> Out of stock
          </span>
        )}
        {provider && (
          <>
            <span>·</span>
            <span>{reward.redemptionCount ?? 0} redeemed</span>
            <Badge tone={reward.active ? 'green' : 'neutral'}>{reward.active ? 'Active' : 'Archived'}</Badge>
          </>
        )}
      </div>

      {provider ? (
        onToggleActive && (
          <Button
            type="button"
            variant={reward.active ? 'outline' : 'secondary'}
            size="sm"
            className="mt-3 w-full"
            onClick={() => onToggleActive(reward)}
          >
            {reward.active ? 'Archive reward' : 'Reactivate reward'}
          </Button>
        )
      ) : (
        onRedeem && (
          <Button
            type="button"
            variant={affordable && !outOfStock ? 'gold' : 'secondary'}
            size="sm"
            className="mt-3 w-full"
            disabled={!affordable || outOfStock}
            loading={loading}
            onClick={() => onRedeem(reward)}
          >
            {outOfStock
              ? 'Out of stock'
              : affordable
                ? 'Redeem'
                : `${formatPoints(reward.pointsCost - (points ?? 0))} more`}
          </Button>
        )
      )}
      {!provider && affordable && !outOfStock && (
        <p className="mt-2 flex items-center justify-center gap-1 text-[0.66rem] text-gold-deep">
          <Check className="h-3 w-3" /> You have enough points
        </p>
      )}
    </div>
  );
}
