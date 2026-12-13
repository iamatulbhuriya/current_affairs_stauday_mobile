import Svg, { Circle, Path } from 'react-native-svg';

type EyeIconProps = {
  size?: number;
  color: string;
};

/** Eye open: from the web app's AuthPasswordField (EyeOpenIcon). */
export function EyeIcon({ size = 20, color }: EyeIconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
    >
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <Circle cx="12" cy="12" r="3" />
    </Svg>
  );
}

/** Eye with a slash: from the web app's AuthPasswordField (EyeClosedIcon). */
export function EyeOffIcon({ size = 20, color }: EyeIconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
    >
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <Circle cx="12" cy="12" r="3" />
      <Path d="m4 4 16 16" strokeLinecap="round" />
    </Svg>
  );
}
