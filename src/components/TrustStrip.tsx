import React from 'react';

const TRUST_ITEMS = [
  'Bar Council enrolment checked',
  'Transparent fees',
  'Hindi & regional languages',
];

export const TrustStrip: React.FC = () => {
  return (
    <aside
      aria-label="Platform Verifications and Trust"
      className="hidden sm:flex items-center justify-center gap-3 md:gap-4 text-center select-none px-4"
    >
      {/* Left gold hairline */}
      <span className="w-[32px] md:w-[64px] h-[1px] bg-[#C9A46A] shrink-0" aria-hidden="true" />

      {/* Trust Items with thin gold slashes */}
      <div className="flex items-center gap-2.5 md:gap-3 flex-nowrap justify-center">
        {TRUST_ITEMS.map((item, idx) => (
          <React.Fragment key={item}>
            <span className="eyebrow-text whitespace-nowrap text-[10px] md:text-[12px]">
              {item}
            </span>
            {idx < TRUST_ITEMS.length - 1 && (
              <span
                className="text-[#C9A46A] font-light text-[11px] md:text-[12px] opacity-90 select-none"
                aria-hidden="true"
              >
                /
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Right gold hairline */}
      <span className="w-[32px] md:w-[64px] h-[1px] bg-[#C9A46A] shrink-0" aria-hidden="true" />
    </aside>
  );
};
