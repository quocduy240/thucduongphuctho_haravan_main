import React from 'react';

interface PageSkeletonProps {
  compact?: boolean;
}

export const PageSkeleton: React.FC<PageSkeletonProps> = ({ compact = false }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải nội dung"
      className={`w-full bg-[#FAF8F4] ${compact ? 'py-8' : 'min-h-[60vh] py-10 sm:py-14'}`}
    >
      <div className="max-w-[1200px] mx-auto px-4 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-3 w-24 rounded bg-[#1E4D3B]/15 pt-skeleton" />
          <div className="h-3 w-3 rounded-full bg-[#1E4D3B]/10" />
          <div className="h-3 w-36 rounded bg-[#1E4D3B]/10 pt-skeleton" />
        </div>
        <div className="space-y-3 max-w-2xl">
          <div className="h-8 sm:h-10 w-3/4 rounded bg-[#1E4D3B]/12 pt-skeleton" />
          <div className="h-4 w-full rounded bg-[#1E4D3B]/8 pt-skeleton" />
          <div className="h-4 w-5/6 rounded bg-[#1E4D3B]/8 pt-skeleton" />
        </div>
        {!compact && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E5E0D5] p-3 space-y-3"
              >
                <div className="aspect-square w-full bg-[#F3EFE6] pt-skeleton" />
                <div className="h-4 w-4/5 rounded bg-[#1E4D3B]/10 pt-skeleton" />
                <div className="h-4 w-2/5 rounded bg-[#1E4D3B]/15 pt-skeleton" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
