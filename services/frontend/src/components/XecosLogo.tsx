'use client';

import React from 'react';
import Image from 'next/image';

interface XecosLogoProps {
  /** 'icon' = interlocking X mark only; 'full' = mark + XECOS wordmark + slogan */
  variant?: 'icon' | 'full';
  /** Additional Tailwind classes for sizing/layout (e.g. "w-9 h-9" or "h-12 w-auto") */
  className?: string;
  /** Optional priority loading for above-the-fold logos */
  priority?: boolean;
}

/**
 * Renders the official XECOS brand logo, automatically switching between
 * light-background and dark-background variants for the full lockup.
 */
export const XecosLogo: React.FC<XecosLogoProps> = ({
  variant = 'icon',
  className = '',
  priority = false,
}) => {
  if (variant === 'full') {
    return (
      <>
        <Image
          src="/images/XECOS-full-logo-color.png"
          alt="XECOS — Virtual Medical Simulation"
          width={2501}
          height={957}
          priority={priority}
          className={`object-contain dark:hidden ${className}`}
        />
        <Image
          src="/images/XECOS-full-logo-white.png"
          alt="XECOS — Virtual Medical Simulation"
          width={2501}
          height={957}
          priority={priority}
          className={`object-contain hidden dark:block ${className}`}
        />
      </>
    );
  }

  return (
    <Image
      src="/images/XECOS-logo-color.png"
      alt="XECOS"
      width={1024}
      height={1024}
      priority={priority}
      className={`object-contain ${className}`}
    />
  );
};
