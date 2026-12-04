'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, RotateCcw, Save, Store } from 'lucide-react';
import { useSession } from '@/lib/session';
import { client, isMock } from '@/lib/client';
import { useAsync } from '@/lib/use-async';
import {
  Alert,
  Button,
  Card,
  Field,
  Input,
  Skeleton,
  Textarea,
  buttonClass,
} from '@/components/ui';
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

interface Form {
  name: string;
  category: string;
  description: string;
  address: string;
  phone: string;
  logoUrl: string;
  bannerUrl: string;
  currency: string;
  pointsPerCurrency: string;
}

export default function SettingsPage() {
  const { token, user, refresh } = useSession();
  const { data, loading, error, reload } = useAsync(
    () => (token ? client.providerBusiness(token) : Promise.resolve(null)),
    [token],
  );
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!data || form) return;
    setForm({
      name: data.business.name,
      category: data.business.category,
      description: data.business.description ?? '',
      address: data.business.address ?? '',
      phone: data.business.phone ?? '',
      logoUrl: data.business.logoUrl ?? '',
      bannerUrl: data.business.bannerUrl ?? '',
      currency: data.business.currency,
      pointsPerCurrency: String(data.business.pointsPerCurrency),
    });
  }, [data, form]);

  const update = (key: keyof Form) => (event: { target: { value: string } }) =>
    setForm((current) => (current ? { ...current, [key]: event.target.value } : current));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !form) return;
    setSaving(true);
    setNotice(null);
    try {
      await client.updateBusiness(token, {
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim() || null,
        address: form.address.trim() || null,
        phone: form.phone.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        bannerUrl: form.bannerUrl.trim() || null,
        currency: form.currency,
        pointsPerCurrency: Number(form.pointsPerCurrency) || 1,
      });
      await refresh();
      reload();
      setNotice({ tone: 'success', message: 'Business details saved.' });
    } catch (err) {
      setNotice({ tone: 'error', message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const resetDemo = () => {
    if (!window.confirm('Reset all demo data in this browser? This cannot be undone.')) return;
    client.resetMock?.();
    window.localStorage.removeItem('khamsa_token');
    window.location.href = '/';
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-[420px] rounded-3xl" />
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

  if (!data || !form) return null;

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
          Workspace
        </p>
        <h1 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          These details appear on your public page and on member cards.
        </p>
      </header>

      {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-soft text-gold-deep">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl text-ink">Business profile</h2>
              <p className="text-xs text-ink-muted">Public and editable at any time.</p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name">
                <Input value={form.name} onChange={update('name')} required />
              </Field>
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
            </div>

            <Field label="Description">
              <Textarea value={form.description} onChange={update('description')} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Address">
                <Input value={form.address} onChange={update('address')} />
              </Field>
              <Field label="Phone">
                <Input value={form.phone} onChange={update('phone')} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Currency">
                <select
                  value={form.currency}
                  onChange={update('currency')}
                  className="h-11 w-full rounded-xl border border-line bg-white/80 px-3.5 text-[0.92rem] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
                >
                  {['SAR', 'AED', 'USD', 'EUR'].map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Points per currency" hint="Earn rate for amounts.">
                <Input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={form.pointsPerCurrency}
                  onChange={update('pointsPerCurrency')}
                />
              </Field>
              <Field label="Logo URL" hint="Optional.">
                <Input value={form.logoUrl} onChange={update('logoUrl')} placeholder="https://…" />
              </Field>
            </div>

            <Field label="Banner image URL" hint="Optional. A wide business image displayed on your cards.">
              <Input
                type="url"
                value={form.bannerUrl}
                onChange={update('bannerUrl')}
                placeholder="https://..."
              />
            </Field>

            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="font-display text-lg text-ink">Public page</h2>
            <p className="mt-1 text-[0.8rem] leading-relaxed text-ink-muted">
              Members find you in the directory and can join from this page.
            </p>
            <div className="mt-3 rounded-xl border border-line bg-cream px-3 py-2 font-mono text-[0.72rem] text-ink-soft">
              /businesses/{data.business.slug}
            </div>
            <Link
              href={`/businesses/${data.business.slug}`}
              className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-3 w-full' })}
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open public page
            </Link>
          </Card>

          <Card>
            <h2 className="font-display text-lg text-ink">Account</h2>
            <dl className="mt-3 space-y-2.5 text-[0.82rem]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">Name</dt>
                <dd className="text-ink">{user?.name ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">Phone</dt>
                <dd className="font-mono text-[0.78rem] text-ink">{user?.phone}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-muted">Role</dt>
                <dd className="text-ink">{user?.roles.join(', ')}</dd>
              </div>
            </dl>
            <Link
              href="/me"
              className={buttonClass({ variant: 'outline', size: 'sm', className: 'mt-4 w-full' })}
            >
              Switch to member view
            </Link>
          </Card>

          {isMock && (
            <Card className="border-red/25 bg-red-soft/30">
              <h2 className="font-display text-lg text-ink">Demo data</h2>
              <p className="mt-1 text-[0.8rem] leading-relaxed text-ink-muted">
                This browser holds its own copy of the demo. Reset it to the original seed accounts
                and points.
              </p>
              <Button variant="danger" size="sm" className="mt-3 w-full" onClick={resetDemo}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset demo data
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
