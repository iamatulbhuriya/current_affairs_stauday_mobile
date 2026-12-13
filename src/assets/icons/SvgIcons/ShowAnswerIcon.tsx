import React from 'react';
import { Path } from 'react-native-svg';
import { IconBase, type AppIconProps } from '../IconBase';

/** Eye used by "Show answer" — same paths as the web app. */
export function ShowAnswerIcon(props: AppIconProps) {
  return (
    <IconBase fillable={false} {...props}>
      <Path d="M2.83 13.91c1.91 1.9 5.23 4.53 9.02 4.53s7.11-2.63 9.02-4.53c.5-.5.76-.75.92-1.24.11-.35.11-.98 0-1.33-.16-.49-.41-.74-.92-1.24-1.91-1.9-5.23-4.53-9.02-4.53s-7.11 2.63-9.02 4.53c-.5.5-.76.75-.92 1.24-.11.35-.11.98 0 1.33.16.49.41.74.92 1.24Z" />
      <Path d="M9.7 12c0 1.18.96 2.14 2.14 2.14s2.14-.96 2.14-2.14-.96-2.14-2.14-2.14-2.14.96-2.14 2.14Z" />
    </IconBase>
  );
}
