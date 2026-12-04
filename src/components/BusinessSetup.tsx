'use client';

import { useState } from 'react';
import { ArrowLeft, Store } from 'lucide-react';
import Link from 'next/link';
import { Brand } from './Brand';
import { Alert, Button, Card, Field, Input, Textarea, buttonClass } from './ui';
import { useSession } from '@/lib/session';
import { client } from '@/lib/client';
import { errorMessage } from '@/lib/data-error';

const categories = [
  'Coffee',
  'Bakery',
  'Beauty',
  'Fitness',
  'Retail',
  'Restaurant',
  'Wellness',
  'Other',
];

export function BusinessSetup() {
  const { token, user, refresh, signOut } = useSession();
  const [form, setForm] = useState({
    name: '',
    category: 'Coffee',
    description: '',
    address: '',
    phone: user?.phone ?? '',
    pointsPerCurrency: '1',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      await client.createBusiness(token, {
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim() || null,
        address: form.address.trim() || null,
        phone: form.phone.trim() || null,
        pointsPerCurrency: Number(form.pointsPerCurrency) || 1,
      });
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const signOutAndLeave = () => {
    signOut();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 md:px-8">
        <Brand />
        <div className="flex items-center gap-3 text-sm">
          <Link href="/me" className="text-ink-muted hover:text-ink">
            Member view
          </Link>
          <button type="button" onClick={signOutAndLeave} className="text-ink-muted hover:text-ink">
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-[0.9fr_1.1fr] md:px-8 md:py-16">
        <div>
          <p className="mb-3 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
            Business workspace
          </p>
          <h1 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink">
            Put your business on the map.
          </h1>
          <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-ink-muted">
            Create your business to start issuing points, publishing rewards, and scanning member
            codes. Your account can still collect points at other places — the two roles are not
            exclusive.
          </p>
          <div className="mt-8 space-y-3 text-sm text-ink-soft">
            {['Your own branded member cards', 'A printed loyalty QR for daily customer visits', 'A live ledger of every point issued and redeemed'].map(
              (item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                  {item}
                </div>
              ),
            )}
          </div>
          <Link href="/me" className={buttonClass({ variant: 'ghost', size: 'sm', className: 'mt-8' })}>
            <ArrowLeft className="h-4 w-4" />
            Back to member view
          </Link>
        </div>

        <Card>
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-soft text-gold-deep">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl text-ink">New business</h2>
              <p className="text-xs text-ink-muted">You can edit these details later.</p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field label="Business name">
              <Input value={form.name} onChange={update('name')} placeholder="Five Beans Coffee" required />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category">
                <select
                  value={form.category}
                  onChange={update('category')}
                  className="h-11 w-full rounded-xl border border-line bg-white/80 px-3.5 text-[0.92rem] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Points per SAR" hint="Earn rate for amount-based points.">
                <Input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={form.pointsPerCurrency}
                  onChange={update('pointsPerCurrency')}
                />
              </Field>
            </div>

            <Field label="Short description">
              <Textarea
                value={form.description}
                onChange={update('description')}
                placeholder="What should members know about you?"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Address">
                <Input value={form.address} onChange={update('address')} placeholder="Al Olaya, Riyadh" />
              </Field>
              <Field label="Phone">
                <Input value={form.phone} onChange={update('phone')} placeholder="+966…" />
              </Field>
            </div>

            {error && <Alert tone="error">{error}</Alert>}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Create business
            </Button>
          </form>
        </Card>
      </main>
    </div>
  );
}
