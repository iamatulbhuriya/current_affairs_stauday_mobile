import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

type Props = { size?: number; color?: string };

/** Empty inbox tray — used for empty states. */
export function InboxIcon({ size = 24, color = '#FFFFFF' }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x={3.5} y={4.5} width={17} height={15} rx={3} />
      <Path d="M3.5 13.5h4.2l1.3 2h6l1.3-2h4.2" />
    </Svg>
  );
}
