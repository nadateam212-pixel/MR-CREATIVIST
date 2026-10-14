import type { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { colors, spacing } from "../theme";

export function Screen({ children, scroll = true, refreshControl, contentStyle }: {
  children: ReactNode;
  scroll?: boolean;
  refreshControl?: ScrollViewProps["refreshControl"];
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.screenContent, contentStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.screenContent, styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AppHeader({ title, subtitle, onBack, onSearch, right }: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onSearch?: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {onBack ? (
          <IconButton icon="arrow-left" label="Go back" onPress={onBack} />
        ) : (
          <View style={styles.brandMark}>
            <Image source={require("../../assets/icon.png")} style={styles.brandImage} contentFit="cover" accessibilityLabel="MR Creativist" />
          </View>
        )}
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.headerTitle}>{title}</Text>
          {subtitle ? <Text numberOfLines={1} style={styles.headerSubtitle}>{subtitle}</Text> : null}
        </View>
        {right ?? (onSearch ? <IconButton icon="magnify" label="Search" onPress={onSearch} /> : null)}
      </View>
    </View>
  );
}

export function Card({ children, style, onPress, label }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  label?: string;
}) {
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          void Haptics.selectionAsync();
          onPress();
        }}
        style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({ title, onPress, icon, tone = "primary", disabled = false, loading = false, compact = false }: {
  title: string;
  onPress: () => void;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  tone?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
}) {
  const ghost = tone === "ghost";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: loading }}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        tone === "secondary" && styles.buttonSecondary,
        ghost && styles.buttonGhost,
        tone === "danger" && styles.buttonDanger,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed
      ]}
    >
      {loading ? (
        <ActivityIndicator color={ghost ? colors.primary : "white"} />
      ) : icon ? (
        <MaterialCommunityIcons name={icon} size={18} color={ghost ? colors.primary : "white"} />
      ) : null}
      <Text style={[styles.buttonText, ghost && styles.buttonGhostText]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, filled = false }: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  onPress: () => void;
  filled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, filled && styles.iconButtonFilled, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={21} color={filled ? "white" : colors.navy} />
    </Pressable>
  );
}

export function SearchBar({ value, onChangeText, placeholder = "Search...", autoFocus = false }: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <View style={styles.searchBar}>
      <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        autoFocus={autoFocus}
        returnKeyType="search"
        style={styles.searchInput}
        accessibilityLabel={placeholder}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChangeText("")} hitSlop={8}>
          <MaterialCommunityIcons name="close-circle" size={19} color="#A9B2C4" />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({ label, selected = false, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityState={{ selected }}
      onPress={onPress}
      disabled={!onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text numberOfLines={1} style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {action && onAction ? <Pressable onPress={onAction} hitSlop={8}><Text style={styles.sectionAction}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function Field({ label, error, multiline, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, multiline && styles.textarea, error && styles.inputError]}
        multiline={multiline}
        accessibilityLabel={label}
        {...props}
      />
      {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export function StateView({ loading, error, empty, onRetry }: { loading?: boolean; error?: string | null; empty?: string; onRetry?: () => void }) {
  if (loading) return <View style={styles.state}><ActivityIndicator color={colors.primary} size="large" /><Text style={styles.muted}>Loading…</Text></View>;
  if (error) return <View style={styles.state}><MaterialCommunityIcons name="cloud-alert-outline" size={36} color={colors.danger} /><Text style={styles.stateTitle}>Couldn’t load this</Text><Text style={styles.muted}>{error}</Text>{onRetry ? <Button title="Try again" onPress={onRetry} compact /> : null}</View>;
  return <View style={styles.state}><MaterialCommunityIcons name="magnify" size={34} color={colors.muted} /><Text style={styles.stateTitle}>{empty ?? "Nothing here yet"}</Text></View>;
}

export function RemoteImage({ uri, style, accessibilityLabel }: { uri?: string; style?: StyleProp<ImageStyle>; accessibilityLabel: string }) {
  if (!uri) return <View style={[styles.imageFallback, style]}><MaterialCommunityIcons name="image-outline" size={28} color={colors.primary} /></View>;
  return <Image source={{ uri }} style={style} contentFit="cover" transition={180} accessibilityLabel={accessibilityLabel} />;
}

export function Metric({ label, value, icon }: { label: string; value: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }) {
  return (
    <Card style={styles.metric}>
      <View style={styles.metricIcon}><MaterialCommunityIcons name={icon} size={18} color={colors.primary} /></View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text numberOfLines={1} style={styles.mutedSmall}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: spacing.md, paddingBottom: 34, gap: spacing.md },
  header: { marginHorizontal: -spacing.md, marginTop: -spacing.md, paddingHorizontal: spacing.md, paddingVertical: 10, backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerCopy: { flex: 1 },
  headerTitle: { color: colors.navy, fontWeight: "900", fontSize: 18, letterSpacing: -0.25 },
  headerSubtitle: { color: colors.muted, fontSize: 11, marginTop: 1, fontWeight: "600" },
  brandMark: { width: 42, height: 42, borderRadius: 13, overflow: "hidden", backgroundColor: colors.primary },
  brandImage: { width: "100%", height: "100%" },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: spacing.md, gap: spacing.sm, shadowColor: "#10285F", shadowOpacity: 0.055, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.992 }] },
  button: { minHeight: 48, borderRadius: 14, paddingHorizontal: 16, flexDirection: "row", gap: 7, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary },
  buttonCompact: { alignSelf: "flex-start", minHeight: 42, paddingHorizontal: 14 },
  buttonSecondary: { backgroundColor: colors.navy },
  buttonGhost: { backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: "#D6E3FF" },
  buttonDanger: { backgroundColor: colors.danger },
  buttonText: { color: "white", fontWeight: "800", fontSize: 14 },
  buttonGhostText: { color: colors.primary },
  disabled: { opacity: 0.5 },
  iconButton: { width: 42, height: 42, borderRadius: 13, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  iconButtonFilled: { backgroundColor: colors.primary, borderColor: colors.primary },
  searchBar: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  searchInput: { flex: 1, minHeight: 46, color: colors.text, fontSize: 15, paddingVertical: 0 },
  chip: { minHeight: 36, maxWidth: 180, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, borderColor: colors.border, justifyContent: "center", backgroundColor: colors.surface },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontWeight: "700", fontSize: 12 },
  chipTextSelected: { color: "white" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 2 },
  sectionTitle: { color: colors.navy, fontWeight: "900", fontSize: 18, letterSpacing: -0.2 },
  sectionAction: { color: colors.primary, fontWeight: "800", fontSize: 13 },
  field: { gap: 6 },
  fieldLabel: { color: colors.navy, fontWeight: "800", fontSize: 13 },
  input: { minHeight: 50, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 14, fontSize: 16 },
  textarea: { minHeight: 116, paddingTop: 14, textAlignVertical: "top" },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  state: { minHeight: 156, alignItems: "center", justifyContent: "center", gap: 9, padding: spacing.lg },
  stateTitle: { color: colors.text, fontSize: 16, fontWeight: "800", textAlign: "center" },
  muted: { color: colors.muted, textAlign: "center", lineHeight: 19 },
  mutedSmall: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  imageFallback: { backgroundColor: colors.surfaceSoft, alignItems: "center", justifyContent: "center" },
  metric: { flex: 1, minWidth: 92, padding: 12, gap: 5 },
  metricIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSoft },
  metricValue: { color: colors.navy, fontWeight: "900", fontSize: 21 }
});

export const uiStyles = styles;
