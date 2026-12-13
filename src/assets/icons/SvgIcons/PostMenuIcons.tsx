import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

/** Post-menu icons — same paths as the web QuizPostCard menu. */
type Props = { size?: number; color?: string };

const base = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth: 1.8,
});

export function EditIcon({ size = 20, color = '#FFFFFF' }: Props) {
  return (
    <Svg {...base(size, color)}>
      <Path d="M12 20h9" strokeLinecap="round" />
      <Path
        d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function TrashIcon({ size = 20, color = '#FFFFFF' }: Props) {
  return (
    <Svg {...base(size, color)}>
      <Path d="M3 6h18" strokeLinecap="round" />
      <Path d="M8 6V4h8v2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M19 6l-1 14H6L5 6" strokeLinejoin="round" />
      <Path d="M10 11v6M14 11v6" strokeLinecap="round" />
    </Svg>
  );
}

export function CheckCircleIcon({ size = 20, color = '#FFFFFF' }: Props) {
  return (
    <Svg {...base(size, color)}>
      <Circle cx={12} cy={12} r={8} />
      <Path
        d="M8.5 12.5 11 15l4.5-5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function FlagIcon({ size = 20, color = '#FFFFFF' }: Props) {
  return (
    <Svg {...base(size, color)}>
      <Path d="M5 21V4" strokeLinecap="round" />
      <Path d="M5 4h11l-2 4 2 4H5" strokeLinejoin="round" />
    </Svg>
  );
}
