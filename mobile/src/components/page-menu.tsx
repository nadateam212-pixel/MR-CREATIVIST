import { useState } from "react";
import { Image } from "expo-image";
import { API_URL } from "../api/client";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { vars } from "nativewind";
import { useAuthStore } from "../auth/store";
import { paletteVariables, usePalette } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export function NativePageMenu() {
  const [open, setOpen] = useState(false);
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const palette = usePalette();
  const { user, signOut } = useAuthStore();
  type Icon = keyof typeof MaterialCommunityIcons.glyphMap;
  const row = (title: string, icon: Icon, action: () => void, danger = false) => (
    <Pressable key={title} accessibilityRole="button" onPress={() => { setOpen(false); action(); }} className="min-h-14 flex-row items-center gap-4 border-b border-mr-border py-3">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-mr-surfaceSoft"><MaterialCommunityIcons name={icon} size={22} color={danger ? palette.danger : palette.primary}/></View>
      <Text className={danger ? "flex-1 text-[15px] font-semibold text-mr-danger" : "flex-1 text-[15px] font-semibold text-mr-ink"}>{title}</Text>
      <MaterialCommunityIcons name="chevron-right" size={20} color={palette.muted}/>
    </Pressable>
  );
  const section = (title: string) => <Text className="mb-1 mt-6 text-xs font-bold uppercase tracking-widest text-mr-muted">{title}</Text>;
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Open menu" onPress={() => setOpen(true)} className="h-11 w-11 items-center justify-center rounded-xl"><MaterialCommunityIcons name="menu" size={27} color={palette.ink}/></Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
      <View className="flex-1 bg-mr-background" style={vars(paletteVariables(palette))}>
        <SafeAreaView style={{ flex: 1 }}>
          <View className="h-14 flex-row items-center justify-between border-b border-mr-border bg-mr-surface px-5">
            <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => setOpen(false)}><MaterialCommunityIcons name="close" size={27} color={palette.ink}/></Pressable>
            <Text className="text-lg font-extrabold text-mr-ink">Menu</Text><View className="w-7"/>
          </View>
          <ScrollView contentContainerClassName="w-full max-w-[650px] self-center px-5 pb-10" showsVerticalScrollIndicator={false}>
            <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => { setOpen(false); nav.navigate("Tabs", { screen: "Profile" }); }} className="my-4 flex-row items-center gap-4 rounded-2xl bg-mr-primary p-5">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-white/20">{user?.image ? <Image source={{ uri: user.image.startsWith("/") ? API_URL + user.image : user.image }} style={{ width: 56, height: 56, borderRadius: 28 }} contentFit="cover"/> : <MaterialCommunityIcons name="account-circle" size={42} color="white"/>}</View>
              <View className="flex-1"><Text className="text-lg font-bold text-white">{user?.name || "MR Creativist"}</Text>{user && <Text numberOfLines={1} className="text-sm text-white">{user.email}</Text>}</View>
              <MaterialCommunityIcons name="chevron-right" size={27} color="white"/>
            </Pressable>
            {row("Home", "home-outline", () => nav.navigate("Tabs", { screen: "Home" }))}
            {row("Courses", "book-open-page-variant-outline", () => nav.navigate("Courses"))}
            {row("Marketplace", "shopping-outline", () => nav.navigate("Marketplace"))}
            {row("Freelancers", "account-group-outline", () => nav.navigate("Freelancers"))}
            {row("Creative services", "palette-outline", () => nav.navigate("Gigs"))}
            {row("Jobs", "briefcase-outline", () => nav.navigate("Jobs"))}
            {row("Business directory", "office-building-outline", () => nav.navigate("Businesses"))}
            {row("Consulting", "account-tie-outline", () => nav.navigate("Services"))}
            {row("AI Studio", "creation", () => nav.navigate("AIStudio"))}
            {row("Articles", "newspaper-variant-outline", () => nav.navigate("Articles"))}
            {row("Instructors", "school-outline", () => nav.navigate("People", { role: "instructor" }))}
            {row("Sellers", "store-outline", () => nav.navigate("People", { role: "seller" }))}
            {section("Account")}
            {row("Cart", "cart-outline", () => nav.navigate("Cart"))}
            {row("Messages", "message-outline", () => nav.navigate("Messages"))}
            {row("Notifications", "bell-outline", () => nav.navigate("Notifications"))}
            {user ? <>
              {row("Edit profile", "account-edit-outline", () => nav.navigate("EditProfile"))}
              {row("My learning", "book-education-outline", () => nav.navigate("AccountHistory", { kind: "enrollments" }))}
              {row("Orders", "package-variant-closed", () => nav.navigate("AccountHistory", { kind: "orders" }))}
              {row("Bookings", "calendar-outline", () => nav.navigate("AccountHistory", { kind: "bookings" }))}
              {row("Certificates", "certificate-outline", () => nav.navigate("CertificatesWorkbench"))}
              {row("Downloads", "download-outline", () => nav.navigate("Downloads"))}
              {row("Referrals", "gift-outline", () => nav.navigate("Referrals"))}
              {row("Creator dashboard", "view-dashboard-outline", () => nav.navigate("CreatorDashboard"))}
              {row("Workspaces", "briefcase-account-outline", () => nav.navigate("AccountModes"))}
              {user.role === "admin" && row("Admin dashboard", "shield-crown-outline", () => nav.navigate("AdminDashboard"))}
              {user.role === "admin" && row("Manage offers", "image-multiple-outline", () => nav.navigate("AdminOffers"))}
              {row("Change password", "lock-outline", () => nav.navigate("Security"))}
            </> : row("Sign in / Register", "login", () => nav.navigate("Auth", { mode: "login" }))}
            {row("Settings", "cog-outline", () => nav.navigate("SupportSettings"))}
            {row("Help & information", "help-circle-outline", () => nav.navigate("InformationDirectory"))}
            {row("Contact support", "headset", () => nav.navigate("Contact"))}
            {user && row("Log out", "logout", () => { void signOut().finally(() => nav.navigate("Tabs", { screen: "Home" })); }, true)}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  </>;
}
