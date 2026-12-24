import React from 'react';

interface WebLogoProps {
  className?: string;
  size?: number;
}

export const WebLogo: React.FC<WebLogoProps> = ({ className = 'w-9 h-9', size }) => {
  const style = size ? { width: size, height: size } : undefined;
  return (
    <img
      src="/logo.png"
      alt="WebHub Logo"
      className={`object-contain drop-shadow-md hover:scale-105 transition-transform duration-300 ${className}`}
      style={style}
    />
  );
};
