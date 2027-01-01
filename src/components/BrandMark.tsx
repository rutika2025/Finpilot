import React from 'react';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="28" height="28" rx="7" fill="#047857" />
    <path
      d="M7.5 19.5L19.5 8.5M19.5 8.5H11.5M19.5 8.5V16.5"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9.5" cy="17.5" r="1.6" fill="#A7F3D0" />
  </svg>
);
