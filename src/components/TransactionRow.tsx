import { ArrowDownLeft, Dices, Gift, SlidersHorizontal } from 'lucide-react';
import type { Transaction } from '@/lib/types';
import { cn, formatPoints, timeAgo } from '@/lib/format';

const icons = {
  EARN: ArrowDownLeft,
  REDEEM: Gift,
  ADJUST: SlidersHorizontal,
  WHEEL: Dices,
};

export function TransactionRow({
  transaction,
  showMember = false,
  last = false,
}: {
  transaction: Transaction;
  showMember?: boolean;
  last?: boolean;
}) {
  const Icon = icons[transaction.type];
  const isEarn = transaction.type === 'EARN';

  const title = isEarn
    ? showMember
      ? transaction.member?.name ?? 'Khamsa member'
      : transaction.business?.name ?? transaction.note ?? 'Points earned'
    : transaction.type === 'REDEEM'
      ? transaction.reward?.title ?? 'Reward redeemed'
      : transaction.type === 'WHEEL'
        ? transaction.note ?? 'Prize wheel spin'
        : transaction.note ?? 'Points adjusted';

  const subtitle = [
    transaction.business?.name,
    transaction.note && !isEarn ? transaction.note : null,
    timeAgo(transaction.createdAt),
  ]
    .filter(Boolean)
    .join(' · ');

  const tone =
    transaction.type === 'EARN'
      ? 'bg-green-soft text-green'
      : transaction.type === 'REDEEM'
        ? 'bg-gold-soft text-gold-deep'
        : transaction.type === 'WHEEL'
          ? 'bg-gold-soft text-gold-deep'
          : 'bg-cream-2 text-ink-soft';

  return (
    <div
      className={cn(
        'flex items-center gap-3 py-3.5',
        !last && 'border-b border-line/70',
      )}
    >
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', tone)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.88rem] font-medium text-ink">{title}</p>
        <p className="truncate text-[0.7rem] text-ink-muted">{subtitle}</p>
      </div>
      <div className="shrink-0 text-right">
        <p
          className={cn(
            'text-[0.86rem] font-semibold',
            transaction.points > 0 ? 'text-green' : 'text-gold-deep',
          )}
        >
          {transaction.points > 0 ? '+' : ''}
          {formatPoints(transaction.points)}
        </p>
        <p className="text-[0.68rem] text-ink-muted">Balance {transaction.balanceAfter}</p>
      </div>
    </div>
  );
}
