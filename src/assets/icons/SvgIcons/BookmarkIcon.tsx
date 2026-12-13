import React from 'react';
import { Path } from 'react-native-svg';
import { IconBase, type AppIconProps } from '../IconBase';

/** Bookmark (Save) — same path as the web app. `filled` when saved. */
export function BookmarkIcon({ filled = false, ...props }: AppIconProps) {
  return (
    <IconBase filled={filled} {...props}>
      <Path d="M5.51 6.86v9.9c0 1.42 0 2.14.22 2.57.41.81 1.31 1.28 2.23 1.15.5-.06 1.12-.46 2.34-1.24.49-.32.73-.47.99-.55.47-.16.97-.16 1.44 0 .26.09.5.24.99.55 1.22.79 1.84 1.18 2.34 1.24.92.12 1.82-.34 2.23-1.15.22-.44.22-1.15.22-2.57V6.86c0-1.17 0-1.75-.24-2.21-.21-.39-.54-.71-.94-.91-.47-.23-1.07-.23-2.29-.23h-6.07c-1.21 0-1.82 0-2.29.23-.41.2-.74.52-.94.91-.24.45-.24 1.03-.24 2.21Z" />
    </IconBase>
  );
}
