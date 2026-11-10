import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { HomeSections } from '@/components/home/HomeSections';

export default function HomePage() {
  return (
    <div className="relative w-full min-h-screen bg-[#FAF6EE] overflow-x-hidden">
      <Navbar />
      <main id="main-content">
        <Hero />
        <HomeSections />
      </main>
    </div>
  );
}
