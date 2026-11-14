import React from 'react';

interface CourtTabsProps {
  className?: string;
  activeTab?: number;
}

/**
 * Restrained court-file folder tabs along the top edge of a case panel
 */
export function CourtTabs({ className = '' }: CourtTabsProps) {
  return (
    <div className={`flex items-end gap-1.5 pointer-events-none select-none ${className}`} aria-hidden="true">
      {/* Background Tab 1 - Sand/Muted Brass */}
      <div className="h-4 w-14 rounded-t-[6px] border-t border-x border-line bg-sunk/80 transform translate-y-[1px]" />
      {/* Background Tab 2 - Brass accent */}
      <div className="h-5 w-16 rounded-t-[7px] border-t border-x border-brass/40 bg-brass/25 transform translate-y-[1px]" />
      {/* Foreground Tab 3 - Pale Sage */}
      <div className="h-6 w-20 rounded-t-[8px] border-t border-x border-line bg-sage/90 shadow-sm transform translate-y-[1px]" />
    </div>
  );
}
