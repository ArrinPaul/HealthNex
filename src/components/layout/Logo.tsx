"use client";

import Link from 'next/link';

import { useAuth } from '@/contexts/AuthContext';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Use on a permanently dark surface so the wordmark stays readable in light theme. */
  onDark?: boolean;
}

export default function Logo({ className = "", iconOnly = false, size = 'md', onDark = false }: LogoProps) {
  const { isAuthenticated } = useAuth();
  
  const sizeClasses = {
    sm: { icon: 'w-6 h-6', text: 'text-lg', gap: 'gap-2' },
    md: { icon: 'w-10 h-10', text: 'text-2xl', gap: 'gap-3' },
    lg: { icon: 'w-12 h-12', text: 'text-3xl', gap: 'gap-4' },
    xl: { icon: 'w-20 h-20', text: 'text-5xl', gap: 'gap-6' },
  };

  const { icon: iconSize, text: textSize, gap } = sizeClasses[size];

  return (
    <Link href={isAuthenticated ? "/dashboard" : "/"} className={`flex items-center ${gap} ${className} hover:opacity-90 transition-opacity`}>
      <div 
        className={`${iconSize} relative shrink-0`}
      >
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          {/* Hexagon Background */}
          <path 
            d="M50 5L90 27.5V72.5L50 95L10 72.5V27.5L50 5Z" 
            fill="currentColor" 
            fillOpacity="0.1"
            className="text-primary"
          />
          {/* Hexagon Border */}
          <path 
            d="M50 5L90 27.5V72.5L50 95L10 72.5V27.5L50 5Z" 
            stroke="currentColor" 
            strokeWidth="4" 
            strokeLinejoin="round"
            className="text-primary"
          />
          {/* Heartbeat / ECG Line */}
          <path 
            d="M20 50H32L38 35L48 65L58 35L68 65L74 50H80" 
            stroke="currentColor" 
            strokeWidth="5" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className="text-primary"
          />
        </svg>
      </div>
      
      {!iconOnly && (
        <span className={`font-display font-semibold tracking-tight ${textSize} ${onDark ? 'text-white' : 'text-foreground'}`}>
          Health<span className="text-primary">Nex</span>
        </span>
      )}
    </Link>
  );
}

