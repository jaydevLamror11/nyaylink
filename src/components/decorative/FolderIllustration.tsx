import React from 'react';

/**
 * Court case file folder illustration matching Mockup 3
 */
export function FolderIllustration({ className = 'w-24 h-20' }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 120 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Dotted path curling out around the folder - responsive to card hover matching Recording D */}
        <path
          d="M 15 85 C 30 95, 80 100, 105 85 C 115 75, 115 50, 105 35 C 95 25, 75 25, 70 30"
          stroke="#B49A70"
          strokeWidth="2.5"
          strokeDasharray="4 5"
          strokeLinecap="round"
          className="transition-all duration-700 ease-out group-hover:[stroke-dashoffset:-18px]"
        />

        {/* Back folder sheet */}
        <rect x="24" y="32" width="68" height="48" rx="6" fill="#182E28" />

        {/* Brass tab on back paper */}
        <path d="M 64 24 L 84 24 C 86 24, 88 26, 88 28 L 88 32 L 64 32 Z" fill="#B49A70" />

        {/* Group with paper sheets that slightly elevate on hover */}
        <g className="transition-transform duration-300 ease-out group-hover:-translate-y-1">
          {/* Paper 1: White/Cream document */}
          <rect
            x="30"
            y="26"
            width="56"
            height="45"
            rx="3"
            fill="#FFFDF8"
            stroke="#E5DEC9"
            strokeWidth="1"
          />
          {/* Document lines */}
          <line x1="36" y1="34" x2="52" y2="34" stroke="#D5CAAF" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="36" y1="40" x2="78" y2="40" stroke="#D5CAAF" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="36" y1="46" x2="72" y2="46" stroke="#D5CAAF" strokeWidth="1.2" strokeLinecap="round" />

          {/* Paper 2: Offset second document */}
          <rect
            x="34"
            y="30"
            width="54"
            height="44"
            rx="3"
            fill="#FAF6EE"
            stroke="#E5DEC9"
            strokeWidth="1"
          />
        </g>

        {/* Front folder flap: Dark Forest #203C34 */}
        <path
          d="M 20 44 C 20 40, 24 38, 28 38 L 52 38 L 58 44 L 88 44 C 92 44, 96 48, 96 52 L 96 78 C 96 82, 92 86, 88 86 L 28 86 C 24 86, 20 82, 20 78 Z"
          fill="#203C34"
        />

        {/* Folder accent line */}
        <line x1="32" y1="62" x2="68" y2="62" stroke="#FAF6EE" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
      </svg>
    </div>
  );
}
