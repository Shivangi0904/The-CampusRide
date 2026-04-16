import { Animated, DimensionValue, StyleSheet } from "react-native";
import { useEffect, useRef } from "react";
import { useAppTheme } from "@/hooks/useTheme";

export function Skeleton({ height, width = "100%", radius = 16 }: { height: number; width?: DimensionValue; radius?: number }) {
  const { colors } = useAppTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.base,
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: colors.surfaceAlt,
          opacity,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: "hidden",
  },
});
