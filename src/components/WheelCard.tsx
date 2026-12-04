'use client';

import { useState } from 'react';
import { Dices, Sparkles } from 'lucide-react';
import { client } from '@/lib/client';
import { errorMessage } from '@/lib/data-error';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { cn, formatNumber } from '@/lib/format';
import type { Membership, WheelPrize, WheelSpinResponse } from '@/lib/types';

const segmentColors = ['#c2933a', '#f3ecdf', '#966d21', '#ead7ad', '#8a7a60', '#fffdf5'];

export function WheelCard({
  token,
  membership,
  prizes,
  onSpun,
}: {
  token: string;
  membership: Membership;
  prizes: WheelPrize[];
  onSpun: (result: WheelSpinResponse) => void;
}) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<WheelSpinResponse | null>(null);
  const [error, setError] = useState('');

  if (!membership.business.wheelEnabled || prizes.length === 0) return null;

  const cost = membership.business.wheelCost;
  const affordable = membership.points >= cost;
  const segment = 360 / prizes.length;

  const gradient = prizes
    .map((_, index) => {
      const start = index * segment;
      const end = start + segment;
      return `${segmentColors[index % segmentColors.length]} ${start}deg ${end}deg`;
    })
    .join(', ');

  const spin = async () => {
    if (spinning) return;
    setSpinning(true);
    setError('');
    setResult(null);
    try {
      const response = await client.spin(token, membership.id);
      const index = Math.max(
        0,
        prizes.findIndex((prize) => prize.id === response.prize.id),
      );
      const target = (360 - (index * segment + segment / 2)) % 360;
      setRotation((current) => {
        const currentMod = ((current % 360) + 360) % 360;
        const delta = ((target - currentMod + 360) % 360) + 360 * 4;
        return current + delta;
      });
      setResult(response);
      onSpun(response);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSpinning(false);
    }
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-ink">Prize wheel</h2>
          <p className="mt-0.5 text-[0.78rem] text-ink-muted">
            {cost > 0
              ? `Spend ${formatNumber(cost)} points for a spin.`
              : 'Free spins — give it a whirl.'}
          </p>
        </div>
        <Dices className="h-5 w-5 text-gold" />
      </div>

      <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-52 w-52 shrink-0">
          <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1">
            <div className="h-0 w-0 border-x-[9px] border-t-[16px] border-x-transparent border-t-ink" />
          </div>
          <div
            className="h-full w-full rounded-full border-[6px] border-ink shadow-card transition-transform duration-[1600ms] ease-out"
            style={{
              background: `conic-gradient(${gradient})`,
              transform: `rotate(${rotation}deg)`,
            }}
          />
          <div className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-ink bg-cream">
            <Sparkles className="h-6 w-6 text-gold-deep" />
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-3">
          <div className="grid gap-1.5">
            {prizes.slice(0, 6).map((prize, index) => (
              <div key={prize.id} className="flex items-center gap-2 text-[0.78rem] text-ink-soft">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: segmentColors[index % segmentColors.length] }}
                />
                <span className="truncate">{prize.label}</span>
                {prize.points > 0 && (
                  <span className="ml-auto shrink-0 text-ink-muted">
                    +{formatNumber(prize.points)}
                  </span>
                )}
              </div>
            ))}
          </div>

          <Button
            onClick={() => void spin()}
            loading={spinning}
            disabled={!affordable || spinning}
            className="w-full"
          >
            {affordable ? 'Spin the wheel' : 'Not enough points'}
          </Button>

          {result && (
            <div className={cn('rounded-xl border border-gold/40 bg-gold-soft/40 px-3 py-2')}>
              <Badge tone="gold">You won</Badge>
              <p className="mt-1 text-[0.86rem] font-medium text-ink">{result.prize.label}</p>
              {result.prize.points > 0 && (
                <p className="text-[0.74rem] text-ink-muted">
                  +{formatNumber(result.prize.points)} points added
                </p>
              )}
              {result.redemption && (
                <p className="text-[0.74rem] text-ink-muted">
                  {result.redemption.reward?.title ?? 'Free reward'} saved to your card
                </p>
              )}
            </div>
          )}

          {error && <Alert tone="error">{error}</Alert>}
        </div>
      </div>
    </Card>
  );
}
