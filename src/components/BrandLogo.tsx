import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'orange';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-20 h-20 sm:w-24 sm:h-24',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  size = 'sm',
  className = '',
}) => {
  const strokeColor = variant === 'orange' ? '#121212' : '#FF5D22';
  const accentColor = variant === 'orange' ? '#121212' : '#D4FF33';

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${SIZE_MAP[size]} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Team Kodexs SkillGrout gear and motherboard emblem"
        className={`w-full h-full transition-transform duration-300 ${
          variant === 'dark' ? 'group-hover:rotate-12' : ''
        }`}
      >
        {/* Left half: Mechanical Cogwheel */}
        <path
          d="M31 10V16.5C27.4 16.9 24.2 18.4 21.7 20.6L16.6 17L12.6 21L16.2 26.1C14.7 28.4 13.7 31 13.4 33.8H7V39.2H13.6C14.1 41.9 15.2 44.3 16.8 46.5L13.3 51.3L17.3 55.3L22.3 51.7C24.7 53.5 27.7 54.6 31 55V60"
          stroke={strokeColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M31 23C24.4 23 19 28.4 19 35C19 41.6 24.4 47 31 47"
          stroke={strokeColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M31 28.5C27.4 28.5 24.5 31.4 24.5 35C24.5 38.6 27.4 41.5 31 41.5"
          stroke={accentColor}
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Center vertical divider */}
        <line x1="31" y1="8" x2="31" y2="58" stroke={strokeColor} strokeWidth="2.6" strokeLinecap="round" />

        {/* Right half: Motherboard Circuit Traces & Nodes */}
        <path
          d="M31 14H43L48 19H54"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="55.5" cy="19" r="2.6" fill={accentColor} stroke={strokeColor} strokeWidth="1.8" />

        <path
          d="M31 25H46L51 30H56"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="57" cy="30" r="2.6" fill={strokeColor} />

        <path
          d="M31 35H42L46 39H55"
          stroke={accentColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="56.5" cy="39" r="2.6" fill={strokeColor} />

        <path
          d="M31 45H41L46 50H52"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="53.5" cy="50" r="2.6" fill={accentColor} stroke={strokeColor} strokeWidth="1.8" />

        <rect x="35" y="29" width="5.5" height="12" rx="1.2" fill={strokeColor} />
      </svg>
    </span>
  );
};
