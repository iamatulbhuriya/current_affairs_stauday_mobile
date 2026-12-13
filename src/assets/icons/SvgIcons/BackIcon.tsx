import { IconBase, type AppIconProps } from '../IconBase';
import { Path } from 'react-native-svg';

/** Back — public/icons/back-outline.svg / back-filled.svg */
export function BackIcon({ filled = false, ...props }: AppIconProps) {
  return (
    <IconBase filled={filled} {...props}>
      {/* Stroke color comes from IconBase (the `color` prop). */}
      <Path d="M19 12H5M12 19l-7-7 7-7" strokeWidth={1.8} />
    </IconBase>
  );
}
