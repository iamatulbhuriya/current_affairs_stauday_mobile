import React from 'react';
import Svg, { Path } from 'react-native-svg';

type Props = { size?: number; color?: string; filled?: boolean };

/** Rating star (same path as the web feedback form). */
export function StarIcon({ size = 28, color = '#F5B301', filled }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3.2l2.55 5.17 5.7.83-4.12 4.02.97 5.68L12 16.3l-5.1 2.68.97-5.68-4.12-4.02 5.7-.83L12 3.2Z"
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
