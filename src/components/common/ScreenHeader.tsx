import React from 'react';
import { type StyleProp, type ViewStyle, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../../assets/icons/SvgIcons/BackIcon';
import { strings } from '../../constants/strings';
import { useTheme } from '../../theme';
import { Header, HEADER_ICON_SIZE, HeaderIconButton } from './Header';

export type ScreenHeaderProps = {
  /** Centered title. */
  title?: React.ReactNode;
  /**
   * Show the back button. Defaults to `true`; it only renders when there
   * is a screen to go back to.
   */
  back?: boolean;
  /** Custom back action (defaults to `navigation.goBack()`). */
  onBack?: () => void;
  /** Replaces the back button entirely (e.g. a "Cancel" text button). */
  left?: React.ReactNode;
  /** Right slot, e.g. `HeaderIconButton`s. */
  right?: React.ReactNode;
  /** Hairline under the header. */
  bordered?: boolean;
  /** Skip the top safe-area padding (e.g. inside a modal sheet). */
  withSafeArea?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * App header for stack screens, used instead of the native-stack header
 * (`headerShown: false`): safe-area padding, a back button, a centered
 * title and an optional right slot — same look as the tab screens' Header.
 *
 *   <ScreenHeader title="Settings" />
 *   <ScreenHeader title="Bookmarks" right={<HeaderIconButton … />} />
 */
export function ScreenHeader({
  title,
  back = true,
  onBack,
  left,
  right,
  bordered = false,
  withSafeArea = true,
  style,
}: ScreenHeaderProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const showBack = back && (onBack != null || navigation.canGoBack());
  const leftSlot =
    left ??
    (showBack ? (
      <HeaderIconButton
        accessibilityLabel={strings.common.back}
        icon={<BackIcon size={HEADER_ICON_SIZE} color={colors.foreground} />}
        onPress={onBack ?? (() => navigation.goBack())}
      />
    ) : null);

  return (
    <View
      style={[
        { backgroundColor: colors.background },
        withSafeArea && { paddingTop: insets.top },
        style,
      ]}
    >
      <Header title={title} left={leftSlot} right={right} bordered={bordered} />
    </View>
  );
}
