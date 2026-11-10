'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { api } from '@/lib/api';
import { useSession } from '@/lib/auth/use-session';

export function DashboardFrame({ children }: { children: ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    await api.signOut();
    router.replace('/');
  };

  return (
    <div className="min-h-[100dvh] bg-[#0A0E16] text-[#F3EDE2]">
      <header className="border-b border-[rgba(243,237,226,0.12)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/logo.svg" alt="" width={24} height={28} />
            <span className="font-playfair text-[20px] font-medium">NyayLink</span>
            <span className="hidden rounded border border-[rgba(201,164,106,0.35)] px-1.5 py-0.5 text-[11px] uppercase tracking-[0.14em] text-[#C9A46A] sm:inline">
              Advocate
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-[14px] sm:gap-3" aria-label="Dashboard">
            <Link href="/" className="rounded-md px-2 py-1.5 text-[#A39B8C] hover:text-[#F3EDE2]">Home</Link>
            <Link href="/discover" className="rounded-md px-2 py-1.5 text-[#A39B8C] hover:text-[#F3EDE2]">Directory</Link>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="flex items-center gap-1.5 rounded-md border border-[rgba(243,237,226,0.12)] px-3 py-1.5 text-[#F3EDE2] hover:border-[#C9A46A] disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden />
              {signingOut ? 'Signing out' : 'Sign out'}
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {session?.name && <span className="sr-only">Signed in as {session.name}</span>}
        {children}
      </main>
      <p className="pb-8 text-center text-[12px] text-[#A39B8C]">General information, not legal advice.</p>
    </div>
  );
}
