import { Animated, StyleSheet, Text, View } from "react-native";
import { useEffect, useRef } from "react";
import { useAppTheme } from "@/hooks/useTheme";

export function Toast({ message }: { message: string }) {
  const { colors } = useAppTheme();
  const translateY = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(translateY, { toValue: -80, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [translateY]);

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ translateY }] }]}>
      <View style={[styles.toast, { backgroundColor: colors.primary }]}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 14,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 40,
  },
  toast: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  text: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
});
