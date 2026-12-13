import React, { type ReactNode } from 'react';
import Svg from 'react-native-svg';

export const ICON_SIZE = 22;

export type AppIconProps = {
  /** Width and height in pt. */
  size?: number;
  /** Stroke (and fill, when `filled`) color. */
  color?: string;
  filled?: boolean;
};

type IconBaseProps = AppIconProps & {
  children: ReactNode;
  /** Solid fill when `filled` (home, star, …). Stroke-only icons set this false. */
  fillable?: boolean;
};

/** Shared shell for 24×24 outline/filled icons (react-native-svg). */
export function IconBase({
  filled = false,
  fillable = true,
  size = ICON_SIZE,
  color = '#FFFFFF',
  children,
}: IconBaseProps) {
  const strokeOnly = !fillable;
  return (
    <Svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      // Lets children use "currentColor" and still follow the theme.
      color={color}
      fill={fillable && filled ? color : 'none'}
      stroke={color}
      strokeWidth={strokeOnly && filled ? 2 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}
