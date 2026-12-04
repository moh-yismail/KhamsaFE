'use client';

import { Stamp } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { cn } from '@/lib/format';
import type { Membership } from '@/lib/types';

export function StampCard({
  membership,
  claiming,
  onClaim,
}: {
  membership: Membership;
  claiming?: boolean;
  onClaim: () => void;
}) {
  if (membership.stampTarget <= 0) return null;

  const filled = membership.stampProgress;
  const slots = Array.from({ length: membership.stampTarget });

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg text-ink">Visit card</h3>
          <p className="mt-0.5 text-[0.76rem] text-ink-muted">
            {membership.business.visitReward ?? 'One free reward when your card is full'}
          </p>
        </div>
        {membership.stampsAvailable > 0 && (
          <Badge tone="gold">{membership.stampsAvailable} ready</Badge>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {slots.map((_, index) => {
          const active = index < filled;
          return (
            <span
              key={index}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full border transition-colors',
                active
                  ? 'border-gold bg-gold text-cream'
                  : 'border-dashed border-line bg-cream-2/60 text-ink-muted/50',
              )}
            >
              <Stamp className="h-4 w-4" />
            </span>
          );
        })}
      </div>

      <p className="mt-3 text-[0.72rem] text-ink-muted">
        {filled} of {membership.stampTarget} stamps · {membership.visits} total visits
      </p>

      <Button
        size="sm"
        className="mt-4 w-full"
        disabled={membership.stampsAvailable <= 0}
        loading={claiming}
        onClick={onClaim}
      >
        {membership.stampsAvailable > 0 ? 'Claim free reward' : 'Keep visiting to fill the card'}
      </Button>
    </Card>
  );
}
