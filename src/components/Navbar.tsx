'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
  { label: 'Resources', href: '#resources' },
  { label: 'Contact', href: '#contact' },
];

export const Navbar: React.FC = () => {
  const [activeItem, setActiveItem] = useState('Home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="absolute top-0 left-0 right-0 z-40 w-full h-[10vh] min-h-[76px] max-h-[100px] border-b border-[rgba(201,164,106,0.15)] px-[6vw] flex items-center justify-between pointer-events-auto">
      {/* Left: Gold shield logo mark + "NyayLink" in Playfair Display 500, ~2.4vw, color #E9CFA0 */}
      <Link
        href="/"
        className="flex items-center gap-[0.85vw] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
      >
        <div className="relative w-[34px] sm:w-[38px] aspect-[40/46] shrink-0">
          <Image
            src="/logo.svg"
            alt="NyayLink Shield Emblem"
            fill
            priority
            className="w-full h-full object-contain"
          />
        </div>
        <span className="font-playfair font-medium text-[clamp(26px,2.55vw,42px)] text-[#E9CFA0] leading-none pt-0.5 tracking-normal">
          NyayLink
        </span>
      </Link>

      {/* Center links: Home (active, ivory #F3EDE2, 2px gold underline #C9A46A offset 14px), About, Features, Resources, Contact. Inter/Geist 15px, ivory at 85% opacity, ~4.3vw gap. */}
      <ul className="hidden lg:flex items-center gap-[4.3vw]">
        {NAV_ITEMS.map((item) => {
          const isActive = activeItem === item.label;
          return (
            <li key={item.label} className="relative flex items-center">
              <a
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveItem(item.label);
                }}
                className={`text-[15px] transition-colors duration-200 py-1 ${
                  isActive
                    ? 'text-[#F3EDE2] font-normal underline decoration-2 decoration-[#C9A46A] underline-offset-[14px]'
                    : 'text-[#F3EDE2]/85 hover:text-[#F3EDE2] font-normal'
                }`}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>

      {/* Right: "Get Started →" fully rounded pill (radius 999px), 1px border #C9A46A, transparent background, text #E9CFA0, padding 14px 28px. Hover fills with gold. */}
      <div className="hidden sm:flex items-center">
        <Link
          href="/get-started"
          className="group flex items-center justify-center rounded-full border border-[#C9A46A] bg-transparent text-[#E9CFA0] text-[15px] font-normal px-[36px] py-[13px] hover:bg-[#C9A46A] hover:text-[#0A0E16] transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
        >
          <span>Get Started &rarr;</span>
        </Link>
      </div>

      {/* Mobile menu toggle (<1024px) */}
      <div className="flex lg:hidden items-center">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-[#E9CFA0] hover:text-[#F3EDE2] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Full-Screen Overlay Menu */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
          className="fixed inset-0 top-[10vh] bg-[#0A0E16]/98 backdrop-blur-md z-50 flex flex-col justify-between p-8 lg:hidden"
        >
          <ul className="flex flex-col gap-6 pt-6 border-t border-[rgba(201,164,106,0.15)]">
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

          <div className="pt-6 border-t border-[rgba(201,164,106,0.15)] flex flex-col gap-4">
            <Link
              href="/get-started"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3.5 rounded-full border border-[#C9A46A] text-[#E9CFA0] hover:bg-[#C9A46A] hover:text-[#0A0E16] text-[15px] font-normal transition-colors"
            >
              Get Started &rarr;
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
