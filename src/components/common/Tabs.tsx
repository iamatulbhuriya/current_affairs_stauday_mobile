import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { spacing, useTheme } from '../../theme';
import { Text } from './Text';

export type TabItem<K extends string = string> = {
  key: K;
  label: string;
};

export type TabsProps<K extends string> = {
  tabs: TabItem<K>[];
  activeKey: K;
  onChange: (key: K) => void;
  style?: StyleProp<ViewStyle>;
};

const INDICATOR_HEIGHT = 1.5;
/** Softer than full white/black so the underline doesn't glare. */
const INDICATOR_OPACITY = 0.55;

/**
 * Threads-style text tabs: equal-width tabs, active one bold with an
 * underline that slides between tabs, inactive ones muted, and a hairline
 * across the whole row.
 */
export function Tabs<K extends string>({
  tabs,
  activeKey,
  onChange,
  style,
}: TabsProps<K>) {
  const { colors, typography } = useTheme();
  const [rowWidth, setRowWidth] = useState(0);
  const activeIndex = Math.max(
    0,
    tabs.findIndex(t => t.key === activeKey),
  );
  const tabWidth = tabs.length ? rowWidth / tabs.length : 0;

  const translateX = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(translateX, {
      toValue: activeIndex * tabWidth,
      useNativeDriver: true,
      speed: 20,
      bounciness: 0,
    }).start();
  }, [activeIndex, tabWidth, translateX]);

  const onLayout = (e: LayoutChangeEvent) =>
    setRowWidth(e.nativeEvent.layout.width);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={onLayout}
      style={[
        styles.row,
        {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      {tabs.map(tab => {
        const active = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab.key)}
            style={styles.tab}
          >
            <Text
              style={[
                active ? typography.bodyBold : typography.bodySemibold,
                { color: active ? colors.foreground : colors.muted },
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}

      {tabWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: tabWidth,
              backgroundColor: colors.foreground,
              opacity: INDICATOR_OPACITY,
              transform: [{ translateX }],
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  indicator: {
    position: 'absolute',
    left: 0,
    // Sit on top of the row's hairline, like Threads.
    bottom: -StyleSheet.hairlineWidth,
    height: INDICATOR_HEIGHT,
  },
});
