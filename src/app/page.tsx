import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { LandingMosaicFrame } from '@/components/home/LandingMosaicFrame';
import { Hero } from '@/components/Hero';
import { HomeSections } from '@/components/home/HomeSections';
import { LandingExperience } from '@/components/home/LandingExperience';
import { SiteFooter } from '@/components/SiteFooter';
import { metaText } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return metaText('A clearer path to legal help. · NyayLink', 'Understand your options. Find an advocate. Take the next step.');
}
export default function HomePage() {
  return <div className="min-h-screen bg-paper">
    <a href="#main-content" className="sr-only z-[100] rounded-control bg-forest px-5 py-3 text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content / मुख्य सामग्री पर जाएँ</a>
    <Navbar />
    <LandingExperience><main id="main-content"><Hero mosaicFrame={<LandingMosaicFrame />} /><HomeSections /></main></LandingExperience>
    <SiteFooter />
  </div>;
}
