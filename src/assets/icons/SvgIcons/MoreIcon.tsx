import React from 'react';
import Svg, { Circle } from 'react-native-svg';

type Props = { size?: number; color?: string };

/** Vertical "more" dots (post options menu). */
export function MoreIcon({ size = 18, color = '#FFFFFF' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx={12} cy={5} r={1.5} />
      <Circle cx={12} cy={12} r={1.5} />
      <Circle cx={12} cy={18} r={1.5} />
    </Svg>
  );
}
