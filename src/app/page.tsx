import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Gift,
  QrCode,
  ScanLine,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import { PublicFooter } from '@/components/PublicFooter';
import { DemoCard } from '@/components/DemoCard';
import { BusinessAvatar } from '@/components/BusinessCard';
import { BrandMark } from '@/components/Brand';
import { buttonClass } from '@/components/button-styles';

const featured = [
  {
    name: 'Five Beans Coffee',
    slug: 'five-beans-coffee',
    category: 'Coffee',
    blurb: 'Slow-roasted specialty coffee, baked daily in Al Olaya.',
  },
  {
    name: 'Glow Studio',
    slug: 'glow-studio',
    category: 'Beauty',
    blurb: 'A quiet studio for skin, hair, and a little time to yourself.',
  },
  {
    name: 'Dune Books',
    slug: 'dune-books',
    category: 'Retail',
    blurb: 'An independent bookshop with a small, deliberate shelf.',
  },
];

const steps = [
  {
    icon: QrCode,
    title: 'Join with your phone',
    body: 'One number, one code. No app store, no plastic card, no punch card in your wallet.',
  },
  {
    icon: ScanLine,
    title: 'Scan the business QR',
    body: 'Scan the printed loyalty QR to collect one visit per day. Your visit prize unlocks automatically.',
  },
  {
    icon: Gift,
    title: 'Spend your points',
    body: 'Every point is recorded in a clear ledger. Redeem a reward and the balance updates instantly.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-gold/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-52 -left-40 h-[30rem] w-[30rem] rounded-full bg-gold-soft/25 blur-3xl" />

          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-16 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:py-24">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                <Sparkles className="h-3.5 w-3.5" />
                Points. Rewards. No plastic.
              </p>
              <h1 className="text-balance font-display text-[3.3rem] leading-[0.98] tracking-[-0.02em] text-ink sm:text-[4.1rem]">
                Loyalty that feels <span className="text-gold-deep">local.</span>
              </h1>
              <p className="mt-6 max-w-lg text-[1.02rem] leading-relaxed text-ink-muted">
                Khamsa gives every neighbourhood business a simple loyalty program, and gives
                every customer one beautiful card for all of them.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/businesses" className={buttonClass({ size: 'lg' })}>
                  Explore businesses
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/login" className={buttonClass({ variant: 'outline', size: 'lg' })}>
                  Try the live demo
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-[0.78rem] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-green" /> Works in the browser
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-green" /> No app install
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-green" /> Mock mode for demos
                </span>
              </div>
            </div>

            <div className="px-4 sm:px-10 md:px-0">
              <DemoCard />
            </div>
          </div>
        </section>

        <section className="border-y border-line/70 bg-white/35">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 sm:grid-cols-4 md:px-8">
            {[
              { value: '5', label: 'Neighbourhood businesses' },
              { value: '11', label: 'Member cards in the demo' },
              { value: '1 / day', label: 'Visit per business' },
              { value: '0', label: 'Plastic cards printed' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-[2rem] leading-none text-ink">{stat.value}</p>
                <p className="mt-1.5 text-[0.72rem] uppercase tracking-[0.08em] text-ink-muted">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-20 md:px-8">
          <div className="max-w-xl">
            <p className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
              How it works
            </p>
            <h2 className="font-display text-[2.4rem] leading-[1.05] tracking-tight text-ink">
              Three taps from hello to reward.
            </h2>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-muted">
              The member keeps the card. The business keeps the relationship. Khamsa keeps the
              ledger honest.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-3xl border border-line bg-white/60 p-6 transition-colors hover:border-gold/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-soft text-gold-deep">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-2xl text-line">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 font-display text-xl text-ink">{step.title}</h3>
                  <p className="mt-2 text-[0.86rem] leading-relaxed text-ink-muted">{step.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border-y border-line/70 bg-white/35">
          <div className="mx-auto max-w-6xl px-4 py-16 md:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
                  On the shelf
                </p>
                <h2 className="font-display text-[2.2rem] leading-tight tracking-tight text-ink">
                  A few good places.
                </h2>
              </div>
              <Link
                href="/businesses"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-gold-deep"
              >
                See the directory <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {featured.map((business) => (
                <Link
                  key={business.slug}
                  href={`/businesses/${business.slug}`}
                  className="group rounded-3xl border border-line bg-cream/70 p-5 transition-all hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-card"
                >
                  <div className="flex items-start gap-3">
                    <BusinessAvatar business={business} />
                    <div>
                      <h3 className="font-display text-[1.15rem] text-ink">{business.name}</h3>
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-gold-deep">
                        {business.category}
                      </p>
                    </div>
                    <ArrowUpRight className="ml-auto h-4 w-4 text-ink-muted transition-colors group-hover:text-gold-deep" />
                  </div>
                  <p className="mt-3 text-[0.84rem] leading-relaxed text-ink-muted">{business.blurb}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="business" className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:px-8">
          <div>
            <p className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
              For business
            </p>
            <h2 className="font-display text-[2.5rem] leading-[1.04] tracking-tight text-ink">
              A counter tool, not another dashboard to babysit.
            </h2>
            <p className="mt-4 max-w-lg text-[0.95rem] leading-relaxed text-ink-muted">
              Scan a member code, add points, publish a reward, fulfil a redemption. Everything is
              designed for the person standing at the counter — plus a clean web view for the back
              office.
            </p>
            <ul className="mt-6 space-y-3 text-[0.9rem] text-ink-soft">
              {[
                'A printable business QR for daily customer visits',
                'A complete, auditable points ledger',
                'Rewards with optional stock limits',
                'One account can be both a business and a member',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-green" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/business" className={buttonClass({ size: 'lg' })}>
                <Store className="h-4 w-4" />
                Open business demo
              </Link>
              <Link href="/login" className={buttonClass({ variant: 'outline', size: 'lg' })}>
                Sign in
              </Link>
            </div>
          </div>

          <div className="rounded-[2rem] border border-line bg-white/70 p-5 shadow-card">
            <div className="flex items-center justify-between border-b border-line/70 pb-4">
              <div className="flex items-center gap-2">
                <BrandMark />
                <span className="text-sm font-medium text-ink">Five Beans Coffee</span>
              </div>
              <span className="rounded-full bg-green-soft px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-green">
                Live
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4">
              {[
                { icon: Users, label: 'Members', value: '4' },
                { icon: BarChart3, label: 'Points issued', value: '1,340' },
                { icon: Gift, label: 'Rewards', value: '3' },
                { icon: QrCode, label: 'Pending', value: '1' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-2xl border border-line bg-cream/60 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        {item.label}
                      </p>
                      <Icon className="h-4 w-4 text-gold" />
                    </div>
                    <p className="mt-2 font-display text-2xl text-ink">{item.value}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 rounded-2xl border border-line bg-cream/60 p-4">
              <div className="flex items-center justify-between">
                <p className="text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  Recent activity
                </p>
                <span className="text-[0.66rem] text-gold-deep">Today</span>
              </div>
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between text-[0.82rem]">
                  <span className="text-ink">Sara earned points</span>
                  <span className="font-medium text-green">+25</span>
                </div>
                <div className="flex items-center justify-between text-[0.82rem]">
                  <span className="text-ink">Khalid redeemed espresso</span>
                  <span className="font-medium text-gold-deep">−80</span>
                </div>
                <div className="flex items-center justify-between text-[0.82rem]">
                  <span className="text-ink">Layla joined</span>
                  <span className="text-ink-muted">new member</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 md:px-8">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-ink px-6 py-14 text-center text-cream md:px-12">
            <div className="absolute left-1/2 top-0 h-56 w-[36rem] -translate-x-1/2 rounded-full bg-gold/15 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <BrandMark className="justify-center" />
              <h2 className="mt-5 font-display text-[2.5rem] leading-tight tracking-tight md:text-[3rem]">
                Give your regulars something to come back for.
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-[0.95rem] leading-relaxed text-cream/60">
                The demo runs entirely in your browser. Sign in as a member or a business and try
                the whole loop.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/login" className={buttonClass({ variant: 'gold', size: 'lg' })}>
                  Start the demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/businesses"
                  className={buttonClass({
                    variant: 'outline',
                    size: 'lg',
                    className: 'border-cream/25 text-cream hover:bg-cream/10',
                  })}
                >
                  Browse businesses
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
