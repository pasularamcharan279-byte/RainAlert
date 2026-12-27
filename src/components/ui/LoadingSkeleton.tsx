import React from 'react';

export const LoadingSkeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div
    className={`animate-pulse rounded-lg bg-gradient-to-r from-white/[0.04] via-white/[0.09] to-white/[0.04] ${className}`}
  />
);

export const PlaceListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
  <div className="space-y-3">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-3">
          <LoadingSkeleton className="h-4 w-2/3" />
          <LoadingSkeleton className="h-5 w-14 rounded-full" />
        </div>
        <LoadingSkeleton className="h-3 w-5/6" />
        <div className="flex gap-2 pt-1">
          <LoadingSkeleton className="h-3 w-20" />
          <LoadingSkeleton className="h-3 w-16" />
        </div>
      </div>
    ))}
  </div>
);
