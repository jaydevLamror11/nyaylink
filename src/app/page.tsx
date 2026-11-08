import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';

export default function HomePage() {
  return (
    <div className="relative w-full min-h-screen bg-[#0A0E16] overflow-x-hidden">
      <Navbar />
      <Hero />
    </div>
  );
}
