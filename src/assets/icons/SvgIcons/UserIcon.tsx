import { IconBase, type AppIconProps } from '../IconBase';
import { Ellipse, Path } from 'react-native-svg';

/** User/profile — public/icons/user-outline.svg / user-filled.svg */
export function UserIcon({ filled = false, ...props }: AppIconProps) {
  if (filled) {
    return (
      <IconBase filled {...props}>
        <Path d="M12 13.63c3.98 0 7.33 2.57 8.46 6.06.13.41-.1.86-.53.99-.43.13-15.44.13-15.87 0-.43-.13-.66-.57-.53-.99 1.13-3.49 4.49-6.06 8.46-6.06Z" />
        <Ellipse cx="12.01" cy="7.74" rx="4.07" ry="3.96" />
      </IconBase>
    );
  }

  return (
    <IconBase filled={false} {...props}>
      <Path d="M19.93 20.68c-.43.13-15.44.13-15.87 0-.43-.13-.66-.57-.53-.99 1.13-3.49 4.49-6.06 8.46-6.06 3.98 0 7.33 2.57 8.46 6.06.13.41-.1.86-.53.99" />
      <Ellipse cx="12.01" cy="7.74" rx="4.07" ry="3.96" />
    </IconBase>
  );
}
