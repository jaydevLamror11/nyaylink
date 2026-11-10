'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BadgeCheck,
  CalendarClock,
  FileText,
  Languages,
  Lock,
  Mic,
  Scale,
  Search,
  Wallet,
} from 'lucide-react';
import { PRACTICE_AREAS } from '@/lib/constants/practice-areas';

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0.35, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[12px] uppercase tracking-[0.3em] text-[#C9A46A]">{eyebrow}</p>
      <h2 className="mt-4 font-playfair text-[32px] font-medium leading-[1.15] text-[#F3EDE2] sm:text-[44px]">{title}</h2>
      {intro && <p className="mt-4 text-[16px] leading-relaxed text-[#A39B8C]">{intro}</p>}
    </div>
  );
}

const wrap = 'mx-auto w-full max-w-6xl px-5 sm:px-8';

const STEPS = [
  {
    n: '01',
    title: 'Describe your situation',
    body: 'Speak or type in the language you are most comfortable with. Nothing needs to be in legal vocabulary.',
  },
  {
    n: '02',
    title: 'Understand your options',
    body: 'Get a plain-language overview of the kind of matter it is, which documents to keep ready and what usually comes next.',
  },
  {
    n: '03',
    title: 'Talk to an advocate',
    body: 'Browse advocates by practice area, language and consultation mode, then request a consultation.',
  },
];

const FEATURES = [
  { icon: Mic, title: 'Speak in your language', body: 'Voice and text intake in Hindi, English and ten more Indian languages.' },
  { icon: FileText, title: 'Plain-language guidance', body: 'General information about your rights, written to be understood, not to impress.' },
  { icon: Search, title: 'A neutral directory', body: 'Advocates are listed newest first. Position is never sold and profiles cannot advertise.' },
  { icon: Wallet, title: 'Fees shown up front', body: 'Each profile shows an indicative consultation fee before you request anything.' },
  { icon: CalendarClock, title: 'Video, phone or in person', body: 'Choose the way you want to speak with an advocate and filter the directory by it.' },
  { icon: Lock, title: 'Private by default', body: 'Voice is turned into text for your review and is not recorded. You decide what is sent.' },
];

export function HomeSections() {
  return (
    <>
      {/* About */}
      <section id="about" className="scroll-mt-20 border-t border-[rgba(201,164,106,0.15)] bg-[#0A0E16] py-24 sm:py-32">
        <div className={wrap}>
          <Reveal>
            <SectionHeading
              eyebrow="About NyayLink"
              title="Most people do not know where to start. We help with the first step."
              intro="A legal problem usually begins with questions: Is this serious? Do I need a lawyer? Who can I trust? NyayLink gives you a calm place to ask, and a straight path to a real advocate when you need one."
            />
          </Reveal>

          <ol className="mt-14 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.n}>
                <Reveal delay={i * 0.08} className="h-full">
                  <div className="h-full rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] p-7">
                    <span className="font-playfair text-[40px] leading-none text-[#C9A46A]/80">{s.n}</span>
                    <h3 className="mt-5 text-[19px] font-medium text-[#F3EDE2]">{s.title}</h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-[#A39B8C]">{s.body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 border-t border-[rgba(201,164,106,0.15)] bg-[#0C111B] py-24 sm:py-32">
        <div className={wrap}>
          <Reveal>
            <SectionHeading
              eyebrow="What you get"
              title="Built for people, not for paperwork."
              intro="Every part of NyayLink is designed around one idea: you should understand what is happening and what it will cost before you commit to anything."
            />
          </Reveal>

          <ul className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <li key={f.title}>
                <Reveal delay={(i % 3) * 0.07}>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(201,164,106,0.4)] text-[#C9A46A]">
                    <f.icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                  </div>
                  <h3 className="mt-5 text-[18px] font-medium text-[#F3EDE2]">{f.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#A39B8C]">{f.body}</p>
                </Reveal>
              </li>
            ))}
          </ul>

          <Reveal className="mt-16">
            <div className="flex flex-col gap-4 rounded-xl border border-[rgba(201,164,106,0.3)] bg-[rgba(201,164,106,0.05)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="flex items-start gap-4">
                <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#C9A46A]" strokeWidth={1.6} aria-hidden />
                <div>
                  <p className="text-[16px] font-medium text-[#F3EDE2]">NyayLink is currently a preview</p>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-[#A39B8C]">
                    The directory shows sample profiles, booking is a demonstration and no advocate has been verified with a
                    Bar Council yet. We will say so plainly until that changes.
                  </p>
                </div>
              </div>
              <Link
                href="/discover"
                className="shrink-0 rounded-full border border-[#C9A46A] px-5 py-2.5 text-center text-[14.5px] text-[#E9CFA0] transition-colors hover:bg-[#C9A46A] hover:text-[#0A0E16]"
              >
                Browse the directory
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Practice areas */}
      <section id="areas" className="scroll-mt-20 border-t border-[rgba(201,164,106,0.15)] bg-[#0A0E16] py-24 sm:py-32">
        <div className={wrap}>
          <Reveal>
            <SectionHeading
              eyebrow="Practice areas"
              title="Find help for the problem you actually have."
              intro="Pick the area closest to your situation. You can narrow by language and consultation mode once you are in the directory."
            />
          </Reveal>

          <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PRACTICE_AREAS.map((p, i) => (
              <li key={p.id}>
                <Reveal delay={(i % 3) * 0.05}>
                  <Link
                    href={`/discover?category=${p.id}`}
                    className="group flex items-center justify-between gap-4 rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] px-5 py-5 transition-colors hover:border-[#C9A46A]"
                  >
                    <span className="flex items-center gap-4">
                      <Scale className="h-5 w-5 shrink-0 text-[#C9A46A]" strokeWidth={1.5} aria-hidden />
                      <span className="text-[16px] text-[#F3EDE2]">{p.label}</span>
                    </span>
                    <span aria-hidden className="text-[#C9A46A] transition-transform group-hover:translate-x-1">
                      &rarr;
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Advocate + AI CTAs */}
      <section id="contact" className="scroll-mt-20 border-t border-[rgba(201,164,106,0.15)] bg-[#0C111B] py-24 sm:py-28">
        <div className={`${wrap} grid gap-5 lg:grid-cols-2`}>
          <Reveal className="h-full">
            <div className="flex h-full flex-col rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] p-8 sm:p-10">
              <Languages className="h-7 w-7 text-[#C9A46A]" strokeWidth={1.5} aria-hidden />
              <h2 className="mt-6 font-playfair text-[28px] font-medium leading-tight text-[#F3EDE2]">Have a question right now?</h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-[#A39B8C]">
                Describe your situation in your own words. No account is needed to ask.
              </p>
              <div className="mt-auto pt-8">
                <Link
                  href="/ask"
                  className="inline-flex h-12 items-center rounded-lg bg-[#C9A46A] px-6 text-[15px] font-medium text-[#0A0E16] transition-colors hover:bg-[#D4B47E]"
                >
                  Ask NyayLink
                </Link>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08} className="h-full">
            <div className="flex h-full flex-col rounded-xl border border-[rgba(201,164,106,0.3)] bg-[#111724] p-8 sm:p-10">
              <Scale className="h-7 w-7 text-[#C9A46A]" strokeWidth={1.5} aria-hidden />
              <h2 className="mt-6 font-playfair text-[28px] font-medium leading-tight text-[#F3EDE2]">Are you an advocate?</h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-[#A39B8C]">
                Create a profile with your Bar Council enrolment details and be found by people who need your practice area
                and language. No paid placement, no advertising.
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-8">
                <Link
                  href="/signup?role=advocate"
                  className="inline-flex h-12 items-center rounded-lg border border-[#C9A46A] px-6 text-[15px] text-[#E9CFA0] transition-colors hover:bg-[#C9A46A] hover:text-[#0A0E16]"
                >
                  Create an advocate profile
                </Link>
                <Link href="/login?role=advocate" className="text-[14.5px] text-[#A39B8C] underline-offset-4 hover:text-[#F3EDE2] hover:underline">
                  Advocate sign in
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-[rgba(201,164,106,0.15)] bg-[#070A10] py-14">
      <div className={`${wrap} grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]`}>
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <Image src="/logo.svg" alt="" width={28} height={32} />
            <span className="font-playfair text-[24px] font-medium text-[#E9CFA0]">NyayLink</span>
          </Link>
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-[#A39B8C]">
            India&rsquo;s legal access platform. Plain-language information and a neutral directory of advocates.
          </p>
        </div>

        <nav aria-label="Product">
          <h2 className="text-[12px] uppercase tracking-[0.25em] text-[#C9A46A]">Product</h2>
          <ul className="mt-4 space-y-2.5 text-[14.5px]">
            <li><Link href="/ask" className="text-[#A39B8C] hover:text-[#F3EDE2]">Ask a question</Link></li>
            <li><Link href="/discover" className="text-[#A39B8C] hover:text-[#F3EDE2]">Find an advocate</Link></li>
            <li><Link href="/signup?role=advocate" className="text-[#A39B8C] hover:text-[#F3EDE2]">For advocates</Link></li>
          </ul>
        </nav>

        <nav aria-label="Account">
          <h2 className="text-[12px] uppercase tracking-[0.25em] text-[#C9A46A]">Account</h2>
          <ul className="mt-4 space-y-2.5 text-[14.5px]">
            <li><Link href="/login" className="text-[#A39B8C] hover:text-[#F3EDE2]">Sign in</Link></li>
            <li><Link href="/signup" className="text-[#A39B8C] hover:text-[#F3EDE2]">Create an account</Link></li>
          </ul>
        </nav>
      </div>

      <div className={`${wrap} mt-12 flex flex-col gap-2 border-t border-[rgba(243,237,226,0.08)] pt-6 text-[12.5px] text-[#A39B8C] sm:flex-row sm:items-center sm:justify-between`}>
        <p>General information, not legal advice. For an emergency, call 112.</p>
        <p>&copy; {new Date().getFullYear()} NyayLink</p>
      </div>
    </footer>
  );
}
