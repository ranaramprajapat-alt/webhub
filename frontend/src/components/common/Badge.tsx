import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'brand' | 'secondary' | 'outline' | 'success' | 'warning';
  className?: string;
  onClick?: () => void;
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'secondary', className = '', onClick }) => {
  const base = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors cursor-default';
  
  const variants = {
    brand: 'bg-red-500/10 dark:bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/30 hover:bg-red-500/25 shadow-sm',
    secondary: 'bg-red-50 dark:bg-white/10 text-red-950 dark:text-rose-200 border border-red-200 dark:border-white/15 backdrop-blur-md hover:bg-red-100 dark:hover:bg-white/15',
    outline: 'bg-transparent text-gray-700 dark:text-rose-200/70 border border-red-500/30 hover:border-red-500/50',
    success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30',
  };

  return (
    <span
      onClick={onClick}
      className={`${base} ${variants[variant]} ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </span>
  );
};
