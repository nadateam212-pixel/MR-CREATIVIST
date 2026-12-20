import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { create } from "zustand";
import * as SecureStore from "./storage";
import { DarkTheme, DefaultTheme, type Theme } from "@react-navigation/native";

export const colors = {
  primary: "#155EEF",
  primaryPressed: "#0B4DDB",
  secondary: "#2D7FF9",
  highlight: "#4CC9FF",
  navy: "#071A52",
  ink: "#071A52",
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

export type Palette = { [Key in keyof typeof colors]: string };
export const darkColors: Palette = {
  ...colors, background: colors.darkBackground, surface: colors.darkSurface,
  surfaceSoft: "#182A45", text: colors.darkText, ink: colors.darkText,
  muted: colors.darkMuted, border: colors.darkBorder
};
export type Appearance = "system" | "light" | "dark";
const preferenceKey = "mrcreativist.appearance";
export const useAppearanceStore = create<{ appearance: Appearance; setAppearance: (appearance: Appearance) => void }>((set) => ({
  appearance: "system",
  setAppearance: (appearance) => {
    set({ appearance });
    void SecureStore.setItemAsync(preferenceKey, appearance).catch(() => undefined);
  }
}));
export function useRestoreAppearance() {
  useEffect(() => {
    void SecureStore.getItemAsync(preferenceKey).then((value) => {
      if (value === "light" || value === "dark" || value === "system") useAppearanceStore.setState({ appearance: value });
    }).catch(() => undefined);
  }, []);
}
export function useIsDark() {
  const appearance = useAppearanceStore((state) => state.appearance);
  const system = useColorScheme();
  return appearance === "dark" || (appearance === "system" && system === "dark");
}
export function usePalette(): Palette {
  return useIsDark() ? darkColors : colors;
}
export const radius = { control: 14, card: 18, shell: 22, hero: 24 } as const;

export function paletteVariables(palette: Palette) {
  return {
    "--mr-primary": palette.primary,
    "--mr-secondary": palette.secondary,
    "--mr-highlight": palette.highlight,
    "--mr-navy": palette.navy,
    "--mr-ink": palette.ink,
    "--mr-background": palette.background,
    "--mr-surface": palette.surface,
    "--mr-surface-soft": palette.surfaceSoft,
    "--mr-text": palette.text,
    "--mr-muted": palette.muted,
    "--mr-border": palette.border,
    "--mr-success": palette.success,
    "--mr-warning": palette.warning,
    "--mr-danger": palette.danger,
    "--mr-purple": palette.purple,
    "--mr-cyan": palette.cyan,
    "--mr-orange": palette.orange,
    "--mr-pink": palette.pink,
  } as const;
}
