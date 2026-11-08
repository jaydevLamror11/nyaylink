import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';

export default function HomePage() {
  return (
    <div className="relative w-full min-h-screen bg-[#0B0F17] overflow-x-hidden">
      <Navbar />
      <Hero />
    </div>
  );
}
