import { IconBase, type AppIconProps } from '../IconBase';
import { Path } from 'react-native-svg';

/** Progress — public/icons/progress-outline.svg / progress-filled.svg (stroke-only). */
export function ProgressIcon({ filled = false, ...props }: AppIconProps) {
  return (
    <IconBase filled={filled} fillable={false} {...props}>
      <Path d="M3.5 14.83v2.04c0 1.27 0 1.9.21 2.39.18.43.47.77.83.99.4.25.93.25 1.99.25h13.98M3.5 14.83V3.5M3.5 14.83l3.64-3.64h0c.66-.66.99-.99 1.35-1.13.42-.16.88-.13 1.29.07.35.17.65.54 1.26 1.27h0c.62.75.93 1.12 1.28 1.29.42.2.88.22 1.31.05.36-.14.69-.49 1.35-1.19l5.52-5.8" />
    </IconBase>
  );
}
