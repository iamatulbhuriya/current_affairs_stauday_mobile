import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

type Props = { size?: number; color?: string };

/** Bar chart in a rounded square — used for the Progress shortcut. */
export function StatsIcon({ size = 22, color = '#FFFFFF' }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x={3} y={3} width={18} height={18} rx={5} />
      <Path d="M8 17v-3M12 17V7M16 17v-6" />
    </Svg>
  );
}
