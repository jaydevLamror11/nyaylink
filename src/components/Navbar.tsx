'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Menu, X } from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Discover', href: '#discover' },
  { label: 'For Citizens', href: '#citizens' },
  { label: 'For Advocates', href: '#advocates' },
  { label: 'About', href: '#about' },
];

export const Navbar: React.FC = () => {
  const [activeItem, setActiveItem] = useState('Discover');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="absolute top-0 left-0 right-0 z-40 w-full flex justify-center px-6 md:px-10 pointer-events-auto">
      <nav
        aria-label="Main Navigation"
        className="w-full max-w-[1280px] h-[96px] flex items-center justify-between border-b border-[rgba(243,237,226,0.12)]"
      >
        {/* Left: Shield logo mark (SVG at /public/logo.svg) + "NyayLink" wordmark in display serif, 28px, ivory */}
        <Link
          href="/"
          className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
        >
          <div className="relative w-8 h-9 shrink-0 transition-transform duration-300 group-hover:scale-105">
            <Image
              src="/logo.svg"
              alt="NyayLink Shield Emblem"
              width={32}
              height={36}
              priority
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-display text-[28px] text-[#F3EDE2] tracking-[-0.02em] leading-none pt-0.5">
            NyayLink
          </span>
        </Link>

        {/* Center links: Discover, For Citizens, For Advocates, About. Geist 15px, muted; hover goes to ivory. Active link has 1px gold underline offset 8px. */}
        <ul className="hidden md:flex items-center gap-6 lg:gap-10">
          {NAV_ITEMS.map((item) => {
            const isActive = activeItem === item.label;
            return (
              <li key={item.label}>
                <a
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveItem(item.label);
                  }}
                  className={`relative text-[14px] lg:text-[15px] font-normal transition-colors duration-200 py-1 ${
                    isActive
                      ? 'text-[#F3EDE2]'
                      : 'text-[#A39B8C] hover:text-[#F3EDE2]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute left-0 right-0 -bottom-[8px] h-[1px] bg-[#C9A46A]"
                      aria-hidden="true"
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Right: "Log in" (text link) and "Get Started" (1px gold border, transparent background, ivory text, 44px tall, 2px radius, small right-arrow icon. On hover, fill with gold and switch text to bg color) */}
        <div className="hidden sm:flex items-center gap-5 lg:gap-6">
          <Link
            href="/login"
            className="text-[14px] lg:text-[15px] text-[#A39B8C] hover:text-[#F3EDE2] transition-colors duration-200"
          >
            Log in
          </Link>
          <Link
            href="/get-started"
            className="group flex items-center justify-center h-[44px] px-5 rounded-[2px] border border-[#C9A46A] bg-transparent text-[14px] lg:text-[15px] text-[#F3EDE2] font-normal tracking-[0.01em] hover:bg-[#C9A46A] hover:text-[#0B0F17] transition-all duration-200"
          >
            <span>Get Started</span>
            <ArrowRight
              className="w-4 h-4 ml-2 transition-transform duration-200 group-hover:translate-x-0.5 text-current"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Mobile menu toggle (<640px) */}
        <div className="flex sm:hidden items-center">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[#A39B8C] hover:text-[#F3EDE2] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile Full-Screen Overlay Menu (<640px) */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
          className="fixed inset-0 top-[96px] bg-[#0B0F17]/98 backdrop-blur-md z-50 flex flex-col justify-between p-8 sm:hidden"
        >
          <ul className="flex flex-col gap-6 pt-6 border-t border-[rgba(243,237,226,0.12)]">
            {NAV_ITEMS.map((item) => {
              const isActive = activeItem === item.label;
              return (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={() => {
                      setActiveItem(item.label);
                      setMobileMenuOpen(false);
                    }}
                    className={`block text-xl font-normal py-1 ${
                      isActive ? 'text-[#C9A46A]' : 'text-[#F3EDE2]'
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-4 pb-8 border-t border-[rgba(243,237,226,0.12)] pt-6">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3 text-[15px] text-[#A39B8C] hover:text-[#F3EDE2] transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/get-started"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center w-full h-[48px] rounded-[2px] border border-[#C9A46A] bg-[#C9A46A] text-[#0B0F17] font-medium text-[15px]"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
