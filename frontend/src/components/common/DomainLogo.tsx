import React, { useState } from 'react';
import { Globe } from 'lucide-react';

export function getDomain(url?: string): string {
  if (!url) return '';
  try {
    const formatted = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
    return new URL(formatted).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0];
  }
}

interface DomainLogoProps {
  url: string;
  className?: string;
  fallbackSize?: number;
}

export const DomainLogo: React.FC<DomainLogoProps> = ({
  url,
  className = 'w-4 h-4 rounded-sm object-contain shrink-0',
  fallbackSize = 16,
}) => {
  const [error, setError] = useState(false);
  const domain = getDomain(url);

  if (!domain || error) {
    return <Globe className={className} style={{ width: fallbackSize, height: fallbackSize }} />;
  }

  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  return (
    <img
      src={faviconUrl}
      alt={domain}
      onError={() => setError(true)}
      className={className}
      loading="lazy"
    />
  );
};
