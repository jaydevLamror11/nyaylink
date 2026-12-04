'use client';

import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { useT } from '@/lib/i18n/locale';
import { buttonBase } from './primitives/styles';
import styles from './Hero.module.css';

const POPULAR_TOPICS = ['Rent deposit', 'Unpaid salary', 'Legal notice'];
const panelTitle = 'text-[clamp(18px,1.65vw,23px)] font-medium leading-tight tracking-[-0.01em] text-cream';
const panelLink = `${buttonBase} min-h-11 border border-gold px-5 text-sm text-gold-soft hover:bg-gold hover:text-night-deep`;

export function AdvocatePanel() {
  const t = useT();

  return (
    <section aria-labelledby="hero-advocate-title" className={`${styles.panel} flex flex-col items-start justify-between gap-4`}>
      <div>
        <h3 id="hero-advocate-title" className={panelTitle}>{t('Consult an advocate')}</h3>
        <p className="mt-1 text-sm leading-normal text-cream/80">{t('Discuss your situation with a lawyer.')}</p>
      </div>
      <Link
        href="/discover"
        className={panelLink}
      >
        {t('Find an advocate')}
      </Link>
    </section>
  );
}

export function ConsultationRequestsPanel() {
  const t = useT();

  return (
    <section aria-labelledby="hero-requests-title" className={`${styles.panel} flex flex-col items-start justify-between gap-4`}>
      <div>
        <h3 id="hero-requests-title" className={panelTitle}>{t('Consultation requests')}</h3>
        <p className="mt-1 text-sm leading-normal text-cream/80">{t('Review new requests from clients who chose you.')}</p>
      </div>
      <Link href="/dashboard?requests=pending#consultation-requests" className={panelLink}>
        {t('View pending requests')}
      </Link>
    </section>
  );
}

export function ServiceSearchPanel() {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  function handleServiceSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Integrate service search here using query once the search behavior is specified.
  }

  function selectPopularTopic(topic: string) {
    setQuery(topic);
    inputRef.current?.focus();
  }

  return (
    <section
      aria-labelledby="hero-service-search-title"
      className={`${styles.panel} ${styles.serviceSearch} flex flex-col justify-between gap-3`}
    >
      <h3 id="hero-service-search-title" className={panelTitle}>{t('Find the service you need')}</h3>
      <form onSubmit={handleServiceSearchSubmit} className="flex items-center gap-2 rounded-full border border-gold/60 bg-white/5 pl-3.5 text-cream focus-within:border-gold">
        <Search size={19} className="shrink-0" aria-hidden="true" />
        <label htmlFor="hero-service-search" className="sr-only">{t('Search by issue or topic')}</label>
        <input
          ref={inputRef}
          id="hero-service-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('Search by issue or topic')}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 rounded-sm bg-transparent px-1 text-base placeholder:text-cream/75 min-[1200px]:text-sm"
        />
        <button
          type="submit"
          aria-label={t('Submit service search')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/10 hover:text-gold-soft"
        >
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </form>
      <div className="flex flex-wrap items-center gap-x-3 text-sm text-cream/80 min-[1500px]:gap-x-5">
        <span>{t('Popular:')}</span>
        {POPULAR_TOPICS.map((topic) => {
          const label = t(topic);
          return (
            <button
              key={topic}
              type="button"
              onClick={() => selectPopularTopic(label)}
              className="min-h-11 rounded-sm text-gold-soft underline underline-offset-2 transition-colors hover:text-cream min-[1200px]:min-h-8"
            >
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
