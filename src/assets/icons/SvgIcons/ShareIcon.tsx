import React from 'react';
import { Path } from 'react-native-svg';
import { IconBase, type AppIconProps } from '../IconBase';

/** Share (paper plane) — same path as the web app. */
export function ShareIcon(props: AppIconProps) {
  return (
    <IconBase fillable={false} {...props}>
      <Path d="M10.79 13.21l4.63-4.63M20.16 5.75l-3.91 12.71c-.35 1.14-.53 1.71-.83 1.9-.26.16-.59.19-.87.07-.33-.14-.6-.67-1.13-1.74l-2.48-4.95c-.08-.17-.13-.25-.18-.33-.05-.06-.11-.12-.17-.17-.07-.06-.15-.1-.32-.18l-4.96-2.48c-1.07-.53-1.6-.8-1.74-1.13-.12-.29-.09-.61.07-.87.19-.3.76-.48 1.9-.83l12.71-3.91c.9-.28 1.34-.41 1.65-.3.26.1.47.3.57.57.11.3-.03.75-.3 1.64Z" />
    </IconBase>
  );
}
