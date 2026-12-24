import React, { useRef } from 'react';

interface Glass3DTiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  scale?: number;
  glowColor?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export const Glass3DTiltCard: React.FC<Glass3DTiltCardProps> = ({
  children,
  className = '',
  maxTilt = 12,
  scale = 1.02,
  glowColor = 'rgba(239, 68, 68, 0.4)',
  onClick,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const rafId = useRef<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current);
    }

    rafId.current = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      const mouseX = (clientX - rect.left - width / 2) / (width / 2);
      const mouseY = (clientY - rect.top - height / 2) / (height / 2);

      const rotateX = -mouseY * maxTilt;
      const rotateY = mouseX * maxTilt;

      const glareX = ((clientX - rect.left) / width) * 100;
      const glareY = ((clientY - rect.top) / height) * 100;

      cardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale}) translateZ(10px)`;
      cardRef.current.style.boxShadow = `0 20px 40px -10px ${glowColor}, 0 30px 60px -15px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.3)`;
      cardRef.current.style.transition = 'transform 0.08s ease-out, box-shadow 0.2s ease';

      if (glareRef.current) {
        glareRef.current.style.opacity = '0.35';
        glareRef.current.style.background = `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.4) 0%, rgba(239,68,68,0.2) 30%, transparent 70%)`;
        glareRef.current.style.transition = 'opacity 0.2s ease';
      }
    });
  };

  const handleMouseLeave = () => {
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current);
    }
    if (cardRef.current) {
      cardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1) translateZ(0px)';
      cardRef.current.style.transition = 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.4s ease';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
      glareRef.current.style.transition = 'opacity 0.4s ease';
    }
  };

  return (
    <div
      ref={cardRef}
      className={`glass-3d-card glass-3d-sheen preserve-3d relative overflow-hidden rounded-2xl cursor-pointer ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
    >
      {/* 3D Dynamic Specular Light Glare */}
      <div
        ref={glareRef}
        className="pointer-events-none absolute inset-0 z-20 rounded-2xl"
        style={{ opacity: 0 }}
      />
      {children}
    </div>
  );
};

