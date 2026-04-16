import { useColorScheme } from "react-native";
import { colors } from "@/constants/theme";

export function useAppTheme() {
  const scheme = useColorScheme();
  return {
    scheme: scheme === "dark" ? "dark" : "light",
    colors: scheme === "dark" ? colors.dark : colors.light,
  };
}
