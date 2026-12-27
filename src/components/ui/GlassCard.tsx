import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  strong?: boolean;
  interactive?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  strong = false,
  interactive = false,
  ...props
}) => {
  return (
    <div
      className={`rounded-2xl ${strong ? 'glass-panel-strong' : 'glass-panel'} ${
        interactive
          ? 'transition-all duration-300 hover:border-white/15 hover:bg-[#141e31]/80 hover:-translate-y-0.5 hover:shadow-glow'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
