import React from 'react';
import Svg, { Path } from 'react-native-svg';

type Props = { size?: number; color?: string; strokeWidth?: number };

/** Plain cross (wrong / close). */
export function CrossIcon({
  size = 12,
  color = '#FFFFFF',
  strokeWidth = 2.2,
}: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    >
      <Path d="M7 7l10 10M17 7 7 17" />
    </Svg>
  );
}
