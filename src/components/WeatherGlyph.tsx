import React from 'react';
import { WeatherCondition } from '../types/finance';

interface WeatherGlyphProps {
  condition: WeatherCondition;
  size?: number;
  className?: string;
}

export const WeatherGlyph: React.FC<WeatherGlyphProps> = ({
  condition,
  size = 56,
  className = '',
}) => {
  if (condition === 'Clear Skies') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="13" fill="#047857" fillOpacity="0.14" stroke="#047857" strokeWidth="2.2" />
        <g stroke="#047857" strokeWidth="2.2" strokeLinecap="round">
          <line x1="32" y1="8" x2="32" y2="14" />
          <line x1="32" y1="50" x2="32" y2="56" />
          <line x1="8" y1="32" x2="14" y2="32" />
          <line x1="50" y1="32" x2="56" y2="32" />
          <line x1="15.03" y1="15.03" x2="19.27" y2="19.27" />
          <line x1="44.73" y1="44.73" x2="48.97" y2="48.97" />
          <line x1="48.97" y1="15.03" x2="44.73" y2="19.27" />
          <line x1="19.27" y1="44.73" x2="15.03" y2="48.97" />
        </g>
      </svg>
    );
  }

  if (condition === 'Mostly Sunny') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="27" cy="25" r="10.5" fill="#D97706" fillOpacity="0.16" stroke="#D97706" strokeWidth="2.2" />
        <g stroke="#D97706" strokeWidth="2" strokeLinecap="round">
          <line x1="27" y1="8" x2="27" y2="11.5" />
          <line x1="10" y1="25" x2="13.5" y2="25" />
          <line x1="15" y1="13" x2="17.5" y2="15.5" />
          <line x1="39" y1="13" x2="36.5" y2="15.5" />
        </g>
        <path
          d="M23 47H46.5C50.64 47 54 43.64 54 39.5C54 35.67 51.13 32.51 47.42 32.06C46.08 26.85 41.36 23 35.75 23C29.4 23 24.21 27.93 23.78 34.17C20.51 34.72 18 37.57 18 41C18 44.31 20.24 47 23 47Z"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (condition === 'Partly Cloudy') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="23" cy="23" r="8.5" fill="#D97706" fillOpacity="0.15" stroke="#D97706" strokeWidth="2" />
        <path
          d="M17 48H47C51.42 48 55 44.42 55 40C55 35.87 51.87 32.47 47.85 32.05C46.46 26.29 41.28 22 35.1 22C28.18 22 22.52 27.38 22.04 34.18C17.52 34.67 14 38.49 14 43.13C14 45.82 15.34 48 17 48Z"
          fill="#F1F5F9"
          stroke="#334155"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (condition === 'Overcast') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M15 44H47C51.42 44 55 40.42 55 36C55 31.87 51.87 28.47 47.85 28.05C46.46 22.29 41.28 18 35.1 18C28.18 18 22.52 23.38 22.04 30.18C17.52 30.67 14 34.49 14 39.13C14 41.82 13.8 44 15 44Z"
          fill="#E2E8F0"
          stroke="#475569"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1="24" y1="50" x2="21" y2="55" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="34" y1="50" x2="31" y2="55" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="44" y1="50" x2="41" y2="55" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M15 41H47C51.42 41 55 37.42 55 33C55 28.87 51.87 25.47 47.85 25.05C46.46 19.29 41.28 15 35.1 15C28.18 15 22.52 20.38 22.04 27.18C17.52 27.67 14 31.49 14 36.13C14 38.82 13.8 41 15 41Z"
        fill="#FEE2E2"
        stroke="#DC2626"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M34 41L28 51H34L31 58L40 47H34L37 41H34Z" fill="#DC2626" />
    </svg>
  );
};
