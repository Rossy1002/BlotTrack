import React from 'react';
import blottrackLogo from '../assets/blottrack-logo.png';

export default function BrandLogo({ className = "h-10 w-auto", showText = true }) {
  return (
    <div className="flex items-center gap-3">
      <img
        src={blottrackLogo}
        alt="BlotTrack Official Logo"
        className={className}
      />
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="font-bold text-lg tracking-tight">BlotTrack</span>
          <span className="text-xs opacity-75">Naga City Barangay Blotter System</span>
        </div>
      )}
    </div>
  );
}