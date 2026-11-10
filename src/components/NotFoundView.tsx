'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { useT } from '@/lib/i18n/locale';

const linkCls =
  'rounded-full border border-[rgba(201,164,106,0.45)] px-5 py-2.5 text-[14.5px] text-[#E9CFA0] transition-colors hover:border-[#C9A46A] hover:bg-[#C9A46A] hover:text-[#141210] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]';

export function NotFoundView() {
  const t = useT();
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#0E0C0A] text-[#F3EDE2]">
      <Navbar />
      <main id="main-content" className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <Image src="/logo.svg" alt="" width={44} height={50} className="opacity-90" />
        <p aria-hidden className="mt-8 font-playfair text-[clamp(96px,22vw,200px)] font-medium leading-none text-[#C9A46A]">
          404
        </p>
        <h1 className="mt-4 font-playfair text-[clamp(26px,4vw,40px)] font-medium leading-tight text-[#E9CFA0]">
          {t('This page could not be found')}
        </h1>
        <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-[#A39B8C]">
          {t('The link may be broken or the page may have moved. You can go back home, ask a question or look for an advocate.')}
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="rounded-full bg-[#C9A46A] px-6 py-2.5 text-[14.5px] font-medium text-[#141210] transition-colors hover:bg-[#D4B47E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9CFA0]">
            {t('Back to home')}
          </Link>
          <Link href="/ask" className={linkCls}>{t('Ask a question')}</Link>
          <Link href="/discover" className={linkCls}>{t('Find an advocate')}</Link>
        </div>
        <p className="mt-12 text-[12.5px] text-[#A39B8C]">{t('For an emergency, call 112.')}</p>
      </main>
    </div>
  );
}
