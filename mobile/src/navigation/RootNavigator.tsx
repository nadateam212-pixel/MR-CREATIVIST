import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuthStore } from "../auth/store";
import { colors } from "../theme";
import type { RootStackParamList, TabParamList } from "./types";
import { HomeScreen, ExploreHubScreen, LearnTabScreen, MarketTabScreen, WorkTabScreen, CoursePlayerScreen, CheckoutScreen } from "../screens/main";
import { CoursesScreen, MarketplaceScreen, JobsScreen, FreelancersScreen, BusinessesScreen, GlobalSearchScreen, CourseDetailScreen, ProductDetailScreen, JobDetailScreen, FreelancerProfileScreen, BusinessDetailScreen } from "../screens/catalog";
import { ProfileScreen, AuthScreen, AIStudioScreen, MessagesScreen, WalletScreen, CreatorDashboardScreen, AdminDashboardScreen, SellerStudioScreen, InstructorStudioScreen, SupportSettingsScreen } from "../screens/profile";
import { CourseEditorScreen, ProductEditorScreen } from "../screens/editors";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();
const tabIcons: Record<keyof TabParamList, { active: keyof typeof MaterialCommunityIcons.glyphMap; inactive: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  Home: { active: "home-variant", inactive: "home-variant-outline" },
  Learn: { active: "book-open-page-variant", inactive: "book-open-page-variant-outline" },
  Market: { active: "shopping", inactive: "shopping-outline" },
  Work: { active: "briefcase", inactive: "briefcase-outline" },
  Profile: { active: "account", inactive: "account-outline" }
};

function MainTabs() {
  return <Tabs.Navigator screenOptions={({ route }) => ({ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: "#7C879C", tabBarLabelStyle: { fontWeight: "800", fontSize: 10, marginTop: 1 }, tabBarItemStyle: { paddingTop: 5 }, tabBarStyle: styles.tabBar, tabBarIcon: ({ color, size, focused }) => <MaterialCommunityIcons name={focused ? tabIcons[route.name].active : tabIcons[route.name].inactive} size={size + 1} color={color} /> })}>
    <Tabs.Screen name="Home" component={HomeScreen} /><Tabs.Screen name="Learn" component={LearnTabScreen} /><Tabs.Screen name="Market" component={MarketTabScreen} /><Tabs.Screen name="Work" component={WorkTabScreen} /><Tabs.Screen name="Profile" component={ProfileScreen} />
  </Tabs.Navigator>;
}

export function RootNavigator() {
  const restore = useAuthStore((state) => state.restore); const ready = useAuthStore((state) => state.ready);
  useEffect(() => { void restore(); }, [restore]);
  if (!ready) return <View style={styles.loader}><ActivityIndicator size="large" color={colors.primary} /></View>;
  return <Stack.Navigator screenOptions={{ headerShown: false, animation: "slide_from_right", contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Screen name="Tabs" component={MainTabs} />
    <Stack.Screen name="Explore" component={ExploreHubScreen} /><Stack.Screen name="Search" component={GlobalSearchScreen} />
    <Stack.Screen name="Courses" component={CoursesScreen} /><Stack.Screen name="CourseDetail" component={CourseDetailScreen} /><Stack.Screen name="CoursePlayer" component={CoursePlayerScreen} />
    <Stack.Screen name="Marketplace" component={MarketplaceScreen} /><Stack.Screen name="ProductDetail" component={ProductDetailScreen} /><Stack.Screen name="Checkout" component={CheckoutScreen} />
    <Stack.Screen name="Jobs" component={JobsScreen} /><Stack.Screen name="JobDetail" component={JobDetailScreen} /><Stack.Screen name="Freelancers" component={FreelancersScreen} /><Stack.Screen name="FreelancerProfile" component={FreelancerProfileScreen} /><Stack.Screen name="Businesses" component={BusinessesScreen} /><Stack.Screen name="BusinessDetail" component={BusinessDetailScreen} />
    <Stack.Screen name="AIStudio" component={AIStudioScreen} /><Stack.Screen name="Messages" component={MessagesScreen} /><Stack.Screen name="Wallet" component={WalletScreen} />
    <Stack.Screen name="CreatorDashboard" component={CreatorDashboardScreen} /><Stack.Screen name="SellerStudio" component={SellerStudioScreen} /><Stack.Screen name="InstructorStudio" component={InstructorStudioScreen} /><Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
    <Stack.Screen name="SupportSettings" component={SupportSettingsScreen} /><Stack.Screen name="Auth" component={AuthScreen} options={{ presentation: "modal" }} />
    <Stack.Screen name="ProductEditor" component={ProductEditorScreen} /><Stack.Screen name="CourseEditor" component={CourseEditorScreen} />
  </Stack.Navigator>;
}

const styles = StyleSheet.create({ tabBar: { height: 68, paddingTop: 3, paddingBottom: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.surface, elevation: 12, shadowColor: "#0A2358", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: -3 } }, loader: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background } });
