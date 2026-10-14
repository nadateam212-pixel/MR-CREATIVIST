import { DarkTheme, DefaultTheme, type Theme } from "@react-navigation/native";

export const colors = {
  primary: "#155EEF",
  primaryPressed: "#0B4DDB",
  secondary: "#2D7FF9",
  highlight: "#4CC9FF",
  navy: "#071A52",
  background: "#F6F8FC",
  surface: "#FFFFFF",
  surfaceSoft: "#F0F5FF",
  text: "#111B36",
  muted: "#69738A",
  border: "#E4EAF3",
  success: "#18A66A",
  warning: "#F5A623",
  danger: "#E5484D",
  purple: "#7857F6",
  cyan: "#13B8D3",
  orange: "#FF9D2E",
  pink: "#F65A8B",
  darkBackground: "#07111F",
  darkSurface: "#101C2E",
  darkText: "#F8FAFF",
  darkMuted: "#A8B4C8",
  darkBorder: "#26354B"
} as const;

export const spacing = { xs: 4, sm: 8, md: 14, lg: 20, xl: 28 } as const;

export const lightNavigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.danger
  }
};

export const darkNavigationTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.highlight,
    background: colors.darkBackground,
    card: colors.darkSurface,
    text: colors.darkText,
    border: colors.darkBorder,
    notification: colors.danger
  }
};
