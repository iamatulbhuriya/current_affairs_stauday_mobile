import React from 'react';
import Svg, { Path } from 'react-native-svg';

type Props = { size?: number; color?: string; strokeWidth?: number };

/** Plain check mark. */
export function CheckIcon({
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
      strokeLinejoin="round"
    >
      <Path d="M6 12.5 10 16.5 18 8.5" />
    </Svg>
  );
}
