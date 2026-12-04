import Link from 'next/link';
import { Brand } from './Brand';
import { isMock } from '@/lib/client';

export function PublicFooter() {
  return (
    <footer className="border-t border-line/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-8">
        <div>
          <Brand />
          <p className="mt-2 max-w-xs text-sm text-ink-muted">
            Points, rewards, and a little less plastic. Built for local businesses.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-soft">
          <Link href="/businesses" className="hover:text-ink">
            Directory
          </Link>
          <Link href="/login" className="hover:text-ink">
            Sign in
          </Link>
          <Link href="/me" className="hover:text-ink">
            Member demo
          </Link>
          <Link href="/business" className="hover:text-ink">
            Business demo
          </Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between border-t border-line/60 px-4 py-4 text-[0.68rem] text-ink-muted md:px-8">
        <span>© {new Date().getFullYear()} Khamsa</span>
        <span>{isMock ? 'Static demo · local data' : 'Connected to the Khamsa API'}</span>
      </div>
    </footer>
  );
}
