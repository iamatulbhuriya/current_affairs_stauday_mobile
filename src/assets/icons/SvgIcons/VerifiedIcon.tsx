import React from 'react';
import Svg, { Path } from 'react-native-svg';

/**
 * - `admin`: gold badge for Stauday admins
 * - `student`: blue badge for verified students
 */
export type VerifiedVariant = 'admin' | 'student';

export const VERIFIED_COLORS: Record<VerifiedVariant, string> = {
  admin: '#F5B82E',
  student: '#1D9BF0',
};

type Props = {
  variant?: VerifiedVariant;
  size?: number;
};

/**
 * Verified badge: scalloped seal with a white check.
 * Seal outline from Material Symbols "verified" (Apache-2.0).
 */
export function VerifiedIcon({ variant = 'student', size = 16 }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityLabel={variant === 'admin' ? 'Admin' : 'Verified'}
    >
      <Path
        fill={VERIFIED_COLORS[variant]}
        d="M23 12l-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69L23 12z"
      />
      <Path
        d="M7.6 12.3l2.9 2.9 5.9-5.9"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Which badge (if any) a user gets. Admins always get gold; other users
 * get blue only when `is_verified` is true.
 */
export function getVerifiedVariant(user?: {
  user_type?: string;
  is_verified?: boolean;
}): VerifiedVariant | null {
  if (!user) {
    return null;
  }
  if (user.user_type?.toLowerCase() === 'admin') {
    return 'admin';
  }
  return user.is_verified ? 'student' : null;
}
