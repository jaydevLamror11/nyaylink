'use client';

import React from 'react';

export const RotatingBadge: React.FC = () => {
  return (
    <div
      className="absolute z-20 pointer-events-none hidden lg:block select-none"
      style={{
        left: '88.8%',
        top: '22.5%',
        transform: 'translate(-50%, -50%)',
        width: '7.54vw',
        height: '7.54vw',
        minWidth: '112px',
        minHeight: '112px',
        maxWidth: '132px',
        maxHeight: '132px',
      }}
      aria-label="Verified by Bar Council"
    >
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Rotating outer ring & circular text */}
        <div className="absolute inset-0 w-full h-full animate-spin-badge">
          <svg viewBox="0 0 140 140" className="w-full h-full">
            <defs>
              {/* Top arc for VERIFIED BY */}
              <path
                id="topArc"
                d="M 18, 70 A 52,52 0 0,1 122, 70"
                fill="none"
              />
              {/* Bottom arc for BAR COUNCIL (curves upward so text is upright) */}
              <path
                id="bottomArc"
                d="M 122, 70 A 52,52 0 0,1 18, 70"
                fill="none"
              />
            </defs>

            {/* Thin gold outer boundary circle */}
            <circle
              cx="70"
              cy="70"
              r="68"
              fill="none"
              stroke="#C9A46A"
              strokeWidth="1"
              strokeOpacity="0.8"
            />

            {/* Top text: VERIFIED BY */}
            <text
              fill="#E9CFA0"
              fontSize="10"
              fontFamily="var(--font-geist), sans-serif"
              letterSpacing="0.32em"
              fontWeight="400"
            >
              <textPath
                href="#topArc"
                startOffset="50%"
                textAnchor="middle"
              >
                VERIFIED BY
              </textPath>
            </text>

            {/* Bottom text: BAR COUNCIL */}
            <text
              fill="#E9CFA0"
              fontSize="10"
              fontFamily="var(--font-geist), sans-serif"
              letterSpacing="0.32em"
              fontWeight="400"
            >
              <textPath
                href="#bottomArc"
                startOffset="50%"
                textAnchor="middle"
              >
                BAR COUNCIL
              </textPath>
            </text>

            {/* Left and right separator dots */}
            <circle cx="18" cy="70" r="1.6" fill="#E9CFA0" />
            <circle cx="122" cy="70" r="1.6" fill="#E9CFA0" />
          </svg>
        </div>

        {/* Static center scales of justice icon matching reference */}
        <div className="relative z-10 w-[42%] h-[42%] flex items-center justify-center text-[#E9CFA0]">
          <svg viewBox="0 0 40 40" fill="none" className="w-full h-full">
            {/* Center vertical pole / sword */}
            <line x1="20" y1="6" x2="20" y2="33" stroke="#E9CFA0" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="20" cy="5.5" r="1.6" fill="#E9CFA0" />

            {/* Arched top crossbeam */}
            <path
              d="M 8 13.5 Q 20 10.5 32 13.5"
              stroke="#E9CFA0"
              strokeWidth="1.6"
              fill="none"
              strokeLinecap="round"
            />

            {/* Left pan suspension strings (triangular) */}
            <line x1="8.5" y1="13.5" x2="4.5" y2="22" stroke="#E9CFA0" strokeWidth="1" strokeOpacity="0.8" />
            <line x1="8.5" y1="13.5" x2="12.5" y2="22" stroke="#E9CFA0" strokeWidth="1" strokeOpacity="0.8" />

            {/* Left pan (curved half-oval) */}
            <path
              d="M 3.5 22 C 3.5 25.5, 13.5 25.5, 13.5 22 Z"
              stroke="#E9CFA0"
              strokeWidth="1.2"
              fill="#E9CFA0"
              fillOpacity="0.15"
            />

            {/* Right pan suspension strings (triangular) */}
            <line x1="31.5" y1="13.5" x2="27.5" y2="22" stroke="#E9CFA0" strokeWidth="1" strokeOpacity="0.8" />
            <line x1="31.5" y1="13.5" x2="35.5" y2="22" stroke="#E9CFA0" strokeWidth="1" strokeOpacity="0.8" />

            {/* Right pan (curved half-oval) */}
            <path
              d="M 26.5 22 C 26.5 25.5, 36.5 25.5, 36.5 22 Z"
              stroke="#E9CFA0"
              strokeWidth="1.2"
              fill="#E9CFA0"
              fillOpacity="0.15"
            />

            {/* Stepped pedestal base */}
            <rect x="16" y="32" width="8" height="2" rx="0.5" fill="#E9CFA0" />
            <rect x="13" y="34" width="14" height="2.5" rx="1" fill="#E9CFA0" />
          </svg>
        </div>
      </div>
    </div>
  );
};
