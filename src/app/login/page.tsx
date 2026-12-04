'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, KeyRound, Phone, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Alert, Button, Field, FullScreenLoader, Input, buttonClass } from '@/components/ui';
import { useSession } from '@/lib/session';
import { client, isMock } from '@/lib/client';
import { errorMessage } from '@/lib/data-error';
import { cn } from '@/lib/format';

const demoAccounts = [
  { phone: '+966500000099', name: 'Khamsa', role: 'Admin' },
  { phone: '+966500000002', name: 'Sara', role: 'Member' },
  { phone: '+966500000003', name: 'Khalid', role: 'Member' },
  { phone: '+966500000001', name: 'Omar', role: 'Five Beans Coffee' },
  { phone: '+966500000010', name: 'Noura', role: 'Glow Studio' },
  { phone: '+966500000011', name: 'Faisal', role: 'Butter & Crumb' },
];

function landingPath(user: { roles: string[] } | null, businessCount: number) {
  if (user?.roles?.includes('ADMIN')) return '/admin';
  return businessCount > 0 ? '/business' : '/me';
}

export default function LoginPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Opening sign in" />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessSlug = searchParams.get('business');
  const businessPath = businessSlug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(businessSlug)
    ? `/businesses/${businessSlug}`
    : null;
  const visitBusinessId = searchParams.get('visitBusiness');
  const visitQr = searchParams.get('visitQr');
  const visitPath = visitBusinessId && /^[a-zA-Z0-9_-]+$/.test(visitBusinessId) &&
    visitQr && /^[a-zA-Z0-9_-]{16,128}$/.test(visitQr)
    ? `/visit/${visitBusinessId}?qr=${encodeURIComponent(visitQr)}`
    : null;
  const returnPath = visitPath ?? businessPath;
  const { user, businesses, loading, signIn } = useSession();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [devCode, setDevCode] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [lastRequestTime, setLastRequestTime] = useState<number | null>(null);
  const COOLDOWN_MS = 20_000; // 20 seconds matching BE rate limit

  useEffect(() => {
    if (!loading && user) {
      router.replace(returnPath ?? landingPath(user, businesses.length));
    }
  }, [loading, user, businesses, returnPath, router]);

  const requestCode = async (event?: React.FormEvent, overridePhone?: string) => {
    event?.preventDefault();
    const target = (overridePhone ?? phone).trim();
    if (!target) {
      setError('Enter your phone number first');
      return;
    }
    // Check cooldown — prevent rate limiting (20s minimum between requests)
    const now = Date.now();
    if (lastRequestTime !== null && now - lastRequestTime < COOLDOWN_MS) {
      const remaining = Math.ceil((COOLDOWN_MS - (now - lastRequestTime)) / 1000);
      setError(`Please wait ${remaining} second(s) before requesting another code — OTP rate limit`);
      return;
    }
    setSending(true);
    setError('');
    try {
      const result = await client.requestOtp(target);
      setPhone(result.phone);
      setDevCode(result.devCode ?? '');
      if (result.devCode) setCode(result.devCode);
      setLastRequestTime(now);
      setStep('code');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    setVerifying(true);
    setError('');
    try {
      const result = await signIn(phone, code.trim());
      router.replace(returnPath ?? landingPath(result.user, result.businesses.length));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen md:grid md:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden overflow-hidden bg-ink p-12 text-cream md:flex md:flex-col md:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-gold/15 blur-3xl" />
        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />

        <Brand className="relative [&_span:last-child]:text-cream" />

        <div className="relative max-w-md">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold">
            One card, every place
          </p>
          <h1 className="mt-4 font-display text-[3.2rem] leading-[0.98] tracking-tight">
            Your points are waiting.
          </h1>
          <p className="mt-5 text-[0.98rem] leading-relaxed text-cream/60">
            Sign in with a phone number. In this demo the code appears on screen — no SMS required.
            Every account below is seeded with real points and history.
          </p>

          <div className="mt-10 space-y-2 rounded-2xl border border-cream/10 bg-cream/5 p-4">
            <p className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-gold">
              Try an account
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {demoAccounts.slice(0, 4).map((account) => (
                <button
                  key={account.phone}
                  type="button"
                  onClick={() => {
                    setPhone(account.phone);
                    void requestCode(undefined, account.phone);
                  }}
                  className="rounded-xl border border-cream/10 px-3 py-2 text-left transition-colors hover:border-gold/40 hover:bg-cream/5"
                >
                  <span className="block text-[0.82rem] font-medium text-cream">{account.name}</span>
                  <span className="block text-[0.66rem] text-cream/50">{account.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="relative text-[0.7rem] text-cream/40">
          {isMock ? 'Demo mode · everything is stored in your browser' : 'Connected to the Khamsa API'}
        </p>
      </div>

      <div className="flex min-h-screen flex-col px-5 py-8 md:min-h-0 md:px-12">
        <div className="flex items-center justify-between md:justify-end">
          <Brand className="md:hidden" />
          <Link href="/" className="text-sm text-ink-muted hover:text-ink">
            Back home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-soft text-gold-deep">
              {step === 'phone' ? <Phone className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            </span>
            <h1 className="mt-4 font-display text-[2.15rem] leading-tight tracking-tight text-ink">
              {step === 'phone' ? 'Sign in' : 'Enter the code'}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {step === 'phone'
                ? 'We will send a six-digit code to your phone.'
                : `A code was sent to ${phone}.`}
            </p>
          </div>

          {step === 'phone' ? (
            <form onSubmit={(event) => void requestCode(event)} className="space-y-4">
              <Field label="Phone number" hint="Saudi numbers can be entered as 05… or +9665…">
                <Input
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+966 50 000 0002"
                  inputMode="tel"
                  autoFocus
                />
              </Field>

              {error && <Alert tone="error">{error}</Alert>}

              {/* Cooldown timer display */}
              {lastRequestTime !== null && Date.now() - lastRequestTime < COOLDOWN_MS && (
                <div className="mt-3 flex items-center justify-center">
                  <span className="text-[0.66rem] text-cream/60">
                    Wait {Math.ceil((COOLDOWN_MS - (Date.now() - lastRequestTime)) / 1000)}s
                  </span>
                </div>
              )}

              <Button type="submit" size="lg" disabled={lastRequestTime !== null && Date.now() - lastRequestTime < COOLDOWN_MS} loading={sending} className="w-full">
                Send code
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-4">
              <Field label="Six-digit code">
                <Input
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  inputMode="numeric"
                  autoFocus
                  className="text-center font-mono text-xl tracking-[0.5em]"
                />
              </Field>

              {devCode && (
                <Alert tone="info">
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-gold-deep" />
                    Demo code: <strong className="font-mono tracking-[0.2em]">{devCode}</strong>
                  </span>
                </Alert>
              )}

              {error && <Alert tone="error">{error}</Alert>}

              <Button type="submit" size="lg" loading={verifying} className="w-full" disabled={code.length !== 6}>
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>

              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setCode('');
                    setError('');
                  }}
                  className="text-ink-muted hover:text-ink"
                >
                  Change number
                </button>
                <button
                  type="button"
                  onClick={() => void requestCode()}
                  className="font-medium text-gold-deep hover:underline"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          <div className="mt-8 rounded-2xl border border-line bg-white/50 p-4">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Demo accounts
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {demoAccounts.map((account) => (
                <button
                  key={account.phone}
                  type="button"
                  onClick={() => {
                    setPhone(account.phone);
                    void requestCode(undefined, account.phone);
                  }}
                  className={cn(
                    'rounded-full border border-line bg-cream px-2.5 py-1 text-[0.72rem] text-ink-soft transition-colors',
                    'hover:border-gold/50 hover:text-ink',
                  )}
                >
                  {account.name}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[0.7rem] leading-relaxed text-ink-muted">
              Any new number creates a fresh member account with no points.
            </p>
          </div>

          <Link
            href="/businesses"
            className={buttonClass({ variant: 'ghost', size: 'sm', className: 'mt-6 w-full' })}
          >
            Browse the directory instead
          </Link>
        </div>

        <p className="mx-auto w-full max-w-sm text-[0.68rem] leading-relaxed text-ink-muted">
          By continuing you agree to the demo terms. Real deployments would send this code over SMS
          or WhatsApp.
        </p>
      </div>
    </div>
  );
}
