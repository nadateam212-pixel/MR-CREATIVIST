import { Children, isValidElement, useState, useEffect, useRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  AccessibilityInfo,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageStyle,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type ViewStyle
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { vars } from "nativewind";
import { NativePageMenu } from "./page-menu";
import { API_URL } from "../api/client";
import { paletteVariables, usePalette } from "../theme";

const screenBody = "w-full max-w-[760px] self-center px-4 pt-3 gap-4";
const cardBase = "rounded-[23px] border border-mr-border bg-mr-surface p-4 gap-3";
const pressedStyle: ViewStyle = { opacity: 0.85, transform: [{ scale: 0.99 }] };

function classes(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function Screen({ children, scroll = true, refreshControl, contentStyle, contentClassName, footer, followContent = false }: {
  children: ReactNode;
  scroll?: boolean;
  refreshControl?: ScrollViewProps["refreshControl"];
  contentStyle?: StyleProp<ViewStyle>;
  contentClassName?: string;
  footer?: ReactNode;
  followContent?: boolean;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const opacity = useRef(new Animated.Value(1)).current;
  const offset = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active || reduced) return;
      opacity.setValue(0.85); offset.setValue(9);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 230, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(offset, { toValue: 0, duration: 250, useNativeDriver: Platform.OS !== "web" })
      ]).start();
    }).catch(() => undefined);
    return () => { active = false; opacity.stopAnimation(); offset.stopAnimation(); };
  }, [opacity, offset]);
  const items = Children.toArray(children);
  const header = isValidElement(items[0]) && items[0].type === AppHeader ? items.shift() : null;
  return (
    <View className="flex-1 bg-mr-background" style={vars(paletteVariables(palette))}>
      <SafeAreaView edges={["top"]} style={[styles.flex, { backgroundColor: header ? palette.surface : palette.background }]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          {header}
          <Animated.View style={{ flex: 1, backgroundColor: palette.background, opacity, transform: [{ translateY: offset }] }}>
          {scroll ? (
            <ScrollView
              ref={scrollRef}
              onContentSizeChange={followContent ? () => scrollRef.current?.scrollToEnd({ animated: true }) : undefined}
              keyboardShouldPersistTaps="handled"
              refreshControl={refreshControl}
              showsVerticalScrollIndicator={false}
              contentContainerClassName={classes(screenBody, contentClassName)}
              contentContainerStyle={[{ paddingBottom: Math.max(24, insets.bottom + 12) }, contentStyle]}
            >
              {items}
            </ScrollView>
          ) : (
            <View className={classes(screenBody, "flex-1", contentClassName)} style={[{ paddingBottom: insets.bottom }, contentStyle]}>{items}</View>
          )}
          </Animated.View>
          {footer ? <View className="border-t border-mr-border bg-mr-surface px-4 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) }}><View className="w-full max-w-[760px] self-center">{footer}</View></View> : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

export function AppHeader({ title, onBack, onSearch, right }: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onSearch?: () => void;
  right?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <View className="z-10 border-b border-mr-border bg-mr-surface px-3 py-2 rounded-b-[20px]">
      <View className="relative mx-auto h-12 w-full max-w-[760px] flex-row items-center justify-between">
        <View className="z-10 flex-row items-center gap-1">
          {!onBack && <NativePageMenu />}
          {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} className="h-9 w-9 items-center justify-center"><MaterialCommunityIcons name="arrow-left" color={palette.ink} size={22} /></Pressable> : null}
        </View>
        <View pointerEvents="none" className="absolute inset-y-0 left-[94px] right-[94px] items-center justify-center">
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit className="text-center text-[17px] font-extrabold text-mr-ink">{title}</Text>
        </View>
        <View className="z-10 flex-row items-center">{right ?? (onSearch ? <IconButton icon="magnify" label="Search" onPress={onSearch} /> : null)}</View>
      </View>
    </View>
  );
}

export function Card({ children, style, className, onPress, label }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
  onPress?: () => void;
  label?: string;
}) {
  const layout = classes(cardBase, className);
  if (onPress) {
    return (
      <Pressable
        className={layout}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => { void Haptics.selectionAsync().catch(() => undefined); onPress(); }}
        style={({ pressed }) => [style, pressed && pressedStyle]}
      >
        {children}
      </Pressable>
    );
  }
  return <View className={layout} style={style}>{children}</View>;
}

const buttonTone = {
  primary: "bg-mr-primary",
  secondary: "bg-mr-navy",
  ghost: "border border-mr-border bg-mr-surfaceSoft",
  danger: "bg-mr-danger"
};

export function Button({ title, onPress, icon, tone = "primary", disabled = false, loading = false, compact = false }: {
  title: string;
  onPress: () => void;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  tone?: keyof typeof buttonTone;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
}) {
  const palette = usePalette();
  const color = tone === "ghost" ? palette.primary : "white";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled || loading}
      onPress={() => { void Haptics.selectionAsync().catch(() => undefined); onPress(); }}
      className={classes("min-h-[48px] flex-row items-center justify-center gap-2 rounded-control px-4 py-3", buttonTone[tone], compact && "self-start min-h-11 px-3", (disabled || loading) && "opacity-50")}
      style={({ pressed }) => pressed && pressedStyle}
    >
      {loading ? <ActivityIndicator color={color} /> : icon ? <MaterialCommunityIcons name={icon} size={18} color={color} /> : null}
      <Text className={classes("shrink text-center text-sm font-bold", tone === "ghost" ? "text-mr-primary" : "text-white")}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, filled = false }: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  onPress: () => void;
  filled?: boolean;
}) {
  const palette = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress}
      className={classes("h-11 w-11 items-center justify-center rounded-full border", filled ? "border-mr-primary bg-mr-primary" : "border-mr-border bg-mr-surface")}
      style={({ pressed }) => pressed && pressedStyle}
    >
      <MaterialCommunityIcons name={icon} size={21} color={filled ? "white" : palette.ink} />
    </Pressable>
  );
}

export function SearchBar({ value, onChangeText, placeholder = "Search...", autoFocus = false }: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const palette = usePalette();
  return (
    <View className="min-h-[52px] flex-row items-center gap-3 rounded-[18px] border border-mr-border bg-mr-surfaceSoft px-4">
      <MaterialCommunityIcons name="magnify" size={21} color={palette.muted} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={palette.muted} autoFocus={autoFocus}
        returnKeyType="search" className="min-h-[46px] flex-1 py-0 text-[15px] text-mr-text" accessibilityLabel={placeholder} />
      {value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChangeText("")} hitSlop={8}>
        <MaterialCommunityIcons name="close-circle" size={19} color={palette.muted} />
      </Pressable> : null}
    </View>
  );
}

export function Chip({ label, selected = false, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole={onPress ? "button" : "text"} accessibilityState={{ selected }} onPress={onPress} disabled={!onPress}
      className={classes("min-h-11 max-w-[200px] justify-center rounded-full border px-4", selected ? "bg-mr-primary border-mr-primary" : "bg-mr-surface border-mr-border")}>
      <Text numberOfLines={1} className={classes("text-xs font-bold", selected ? "text-white" : "text-mr-text")}>{label}</Text>
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View className="mt-1 flex-row items-center justify-between gap-3">
      <Text accessibilityRole="header" className="flex-shrink text-[17px] font-extrabold tracking-tight text-mr-ink">{title}</Text>
      {action && onAction ? <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8} className="min-h-11 justify-center"><Text className="text-sm font-bold text-mr-primary">{action}</Text></Pressable> : null}
    </View>
  );
}

export function Field({ label, error, multiline, className, secureTextEntry, ...props }: TextInputProps & { label: string; error?: string }) {
  const palette = usePalette();
  const [visible, setVisible] = useState(false);
  return (
    <View className="gap-2">
      <Text className="text-sm font-bold text-mr-ink">{label}</Text>
      <View className="relative"><TextInput
        placeholderTextColor={palette.muted}
        className={classes("min-h-[50px] rounded-[17px] border bg-mr-surfaceSoft px-4 text-base text-mr-text", error ? "border-mr-danger" : "border-mr-border", multiline && "min-h-[116px] pt-3", className)}
        secureTextEntry={secureTextEntry && !visible}
        style={secureTextEntry ? { paddingRight: 50 } : undefined}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        accessibilityLabel={label}
        {...props}
      />
      {secureTextEntry && <Pressable accessibilityRole="button" accessibilityLabel={visible ? "Hide password" : "Show password"} onPress={() => setVisible(!visible)} className="absolute right-2 top-0 h-full w-10 items-center justify-center"><MaterialCommunityIcons name={visible ? "eye-off-outline" : "eye-outline"} size={22} color={palette.muted}/></Pressable>}
      </View>
      {error ? <Text accessibilityRole="alert" className="text-xs font-semibold text-mr-danger">{error}</Text> : null}
    </View>
  );
}

export function StateView({ loading, error, empty, onRetry }: { loading?: boolean; error?: string | null; empty?: string; onRetry?: () => void }) {
  const palette = usePalette();
  if (loading) return (
    <View accessibilityLabel="Loading" className="gap-3 rounded-card border border-mr-border bg-mr-surface p-5">
      {[0, 1, 2].map((item) => <View key={item} className="flex-row items-center gap-3"><View className="h-12 w-12 rounded-control bg-mr-surfaceSoft" /><View className="flex-1 gap-2"><View className="h-3 w-3/4 rounded-full bg-mr-surfaceSoft" /><View className="h-3 w-1/2 rounded-full bg-mr-surfaceSoft" /></View></View>)}
      <ActivityIndicator color={palette.primary} />
    </View>
  );
  return (
    <View className="min-h-[156px] items-center justify-center gap-3 rounded-card border border-mr-border bg-mr-surface p-5">
      <View className="h-14 w-14 items-center justify-center rounded-full bg-mr-surfaceSoft">
        <MaterialCommunityIcons name={error ? "cloud-alert-outline" : "magnify"} size={28} color={error ? palette.danger : palette.muted} />
      </View>
      <Text className="text-center text-base font-extrabold text-mr-ink">{error ? "Couldn't load this" : empty ?? "Nothing here yet"}</Text>
      {error ? <Text className="text-center leading-5 text-mr-muted">{error}</Text> : null}
      {error && onRetry ? <Button title="Try again" onPress={onRetry} compact /> : null}
    </View>
  );
}

export function RemoteImage({ uri, style, accessibilityLabel, fallback }: { uri?: string; style?: StyleProp<ImageStyle>; accessibilityLabel: string; fallback?: number }) {
  const palette = usePalette();
  const [failedUri, setFailedUri] = useState<string | undefined>();
  if ((!uri || uri === failedUri) && fallback) return <Image source={fallback} style={style} contentFit="cover" accessibilityLabel={accessibilityLabel}/>;
  if (!uri || uri === failedUri) return (
    <View className="items-center justify-center bg-mr-surfaceSoft" style={style}>
      <MaterialCommunityIcons name="image-outline" size={28} color={palette.muted} />
    </View>
  );
  const source = uri.startsWith("/") ? API_URL + uri : uri;
  return <Image source={{ uri: source }} cachePolicy="memory-disk" style={style} contentFit="cover" transition={180}
    accessibilityLabel={accessibilityLabel} onError={() => setFailedUri(uri)} />;
}

export function Metric({ label, value, icon }: { label: string; value: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }) {
  const palette = usePalette();
  return (
    <Card className="min-w-[120px] flex-1 gap-2 p-3">
      <View className="h-9 w-9 items-center justify-center rounded-control bg-mr-surfaceSoft"><MaterialCommunityIcons name={icon} size={20} color={palette.primary} /></View>
      <Text className="text-[23px] font-extrabold tracking-tight text-mr-ink">{value}</Text>
      <Text className="text-xs font-semibold text-mr-muted">{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  brandImage: { width: "100%", height: "100%" }
});

export function FeedbackDialog({ visible, tone = "info", title, message, primaryLabel, onPrimary, onClose, secondaryLabel }: {
  visible: boolean; tone?: "success" | "error" | "info"; title: string; message?: string; primaryLabel: string; onPrimary: () => void; onClose: () => void; secondaryLabel?: string;
}) {
  const palette = usePalette();
  const color = tone === "success" ? palette.success : tone === "error" ? palette.danger : palette.primary;
  return <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
    <View className="flex-1 items-center justify-center px-6" style={[vars(paletteVariables(palette)), { backgroundColor: "rgba(7,17,31,0.55)" }]}>
      <View className="w-full max-w-[400px] rounded-[28px] bg-mr-surface p-6 items-center gap-4">
        <View className="h-20 w-20 rounded-full items-center justify-center" style={{ backgroundColor: color }}><MaterialCommunityIcons name={tone === "success" ? "check" : tone === "error" ? "close" : "shield-check-outline"} color="white" size={42} /></View>
        <Text className="text-2xl text-center text-mr-ink font-black">{title}</Text>
        {message ? <Text className="text-sm text-center leading-5 text-mr-muted">{message}</Text> : null}
        <View className="w-full gap-2"><Button title={primaryLabel} onPress={onPrimary} />{secondaryLabel ? <Button title={secondaryLabel} tone="ghost" onPress={onClose} /> : null}</View>
      </View>
    </View>
  </Modal>;
}
