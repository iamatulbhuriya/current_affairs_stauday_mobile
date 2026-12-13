import { IconBase, type AppIconProps } from '../IconBase';
import { Path } from 'react-native-svg';

/** Home — public/icons/home-outline.svg / home-filled.svg */
export function HomeIcon({ filled = false, ...props }: AppIconProps) {
  return (
    <IconBase filled={filled} {...props}>
      <Path d="M3.5 11.6v5.57c0 1.17 0 1.75.23 2.2.2.39.53.71.92.9.46.23 1.05.23 2.24.23h10.21c1.19 0 1.79 0 2.23-.23.4-.2.72-.52.92-.9.23-.45.23-1.03.23-2.19v-5.57c0-.55 0-.83-.07-1.09-.06-.23-.16-.45-.3-.65-.15-.22-.36-.4-.8-.76l-5.1-4.37c-.8-.68-1.19-1.02-1.64-1.15-.39-.12-.81-.12-1.2 0-.45.13-.84.47-1.64 1.15l-5.1 4.37c-.42.36-.64.55-.8.76-.14.2-.23.41-.3.65-.06.25-.06.54-.06 1.09Z" />
    </IconBase>
  );
}
