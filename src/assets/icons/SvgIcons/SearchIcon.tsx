import { IconBase, type AppIconProps } from '../IconBase';
import { Path } from 'react-native-svg';

/** Search — public/icons/search-outline.svg / search-filled.svg (stroke-only). */
export function SearchIcon({ filled = false, ...props }: AppIconProps) {
  return (
    <IconBase filled={filled} fillable={false} {...props}>
      <Path d="M14.83 14.83l5.67 5.67M10.11 16.72c-3.65 0-6.61-2.96-6.61-6.61s2.96-6.61 6.61-6.61 6.61 2.96 6.61 6.61-2.96 6.61-6.61 6.61Z" />
    </IconBase>
  );
}
