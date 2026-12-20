import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createBottomTabNavigator, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { vars } from "nativewind";
import * as Haptics from "expo-haptics";
import { useCopy } from "../localization";
import { useAuthStore } from "../auth/store";
import { colors, paletteVariables, usePalette } from "../theme";
import * as SecureStore from "../storage";
import { ConversationScreen, MediaViewerScreen, AccountModesScreen, AccountHistoryScreen, NotificationsScreen, EditProfileScreen, GigsScreen, GigDetailScreen, ServicesScreen, ServiceDetailScreen, ArticlesScreen, ArticleDetailScreen, WelcomeScreen, onboardingKey } from "../screens/workspace";

import type { RootStackParamList, TabParamList } from "./types";
import { HomeScreen, ExploreHubScreen, LearnTabScreen, MarketTabScreen, WorkTabScreen, CoursePlayerScreen } from "../screens/main";
import { CoursesScreen, MarketplaceScreen, JobsScreen, FreelancersScreen, BusinessesScreen, GlobalSearchScreen, CourseDetailScreen, CourseReviewsScreen, ProductDetailScreen, JobDetailScreen, FreelancerProfileScreen, BusinessDetailScreen } from "../screens/catalog";
import { ProfileScreen, AuthScreen, VerifyOtpScreen, AIStudioScreen, MessagesScreen, WalletScreen, CreatorDashboardScreen, AdminDashboardScreen, SellerStudioScreen, InstructorStudioScreen, SupportSettingsScreen } from "../screens/profile";
import { FreelancerStudioScreen, ContractsScreen, UploadsScreen, ConsultantStudioScreen, ConsultantEditorScreen, FreelancerEditorScreen, GigEditorScreen, JobsStudioScreen, JobEditorScreen } from "../screens/creator";
import { InformationScreen, InformationDirectoryScreen, RecoverPasswordScreen, ResetPasswordScreen, ContactScreen, CertificateVerifyScreen, SupportAgentScreen } from "../screens/information";
import { ShopsStudioScreen, ShopEditorScreen, CourseManageScreen } from "../screens/studio-management";
import { DownloadsScreen, ReferralsScreen, CertificatesWorkbenchScreen, SecurityScreen } from "../screens/account-tools";
import { PeopleScreen, PublicProfileScreen, ConnectionsScreen } from "../screens/people";
import { CartScreen, CourseCheckoutScreen, CheckoutScreen, OrderDetailScreen, OrderResultScreen } from "../screens/commerce";
import { WorkspaceScreen, WorkspaceDirectoryScreen } from "../screens/records";
import { RoleApplicationScreen } from "../screens/application";
import { PublicInformationScreen, CategoryScreen, CoursePreviewScreen } from "../screens/public";
import { AdminCatalogScreen, AdminUserScreen, AdminFinanceScreen, BlogEditorScreen } from "../screens/admin";
import { AdminOffersScreen } from "../screens/offers";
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

function ModernTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  return <View className="border-t border-mr-border bg-mr-surface px-3 pt-2" style={[vars(paletteVariables(palette)), { paddingBottom: Math.max(insets.bottom, 8), elevation: 8, shadowColor: palette.navy, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: -3 } }]}>
    <View className="mx-auto w-full max-w-[760px] flex-row items-center justify-around gap-1">
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = String(descriptors[route.key].options.tabBarLabel ?? route.name);
        const icons = tabIcons[route.name as keyof TabParamList];
        return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label}
          onPress={() => { const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true }); if (!focused && !event.defaultPrevented) { void Haptics.selectionAsync().catch(() => undefined); navigation.navigate(route.name, route.params); } }}
          onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
          className="min-w-0 flex-1 items-center justify-center gap-1 py-1" style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
          <View className={focused ? "h-9 w-14 rounded-[17px] bg-mr-primary items-center justify-center" : "h-9 w-14 items-center justify-center"}>
            <MaterialCommunityIcons name={focused ? icons.active : icons.inactive} color={focused ? "white" : palette.muted} size={24} />
          </View>
          <Text numberOfLines={1} className={focused ? "text-[11px] font-extrabold text-mr-primary" : "text-[11px] font-semibold text-mr-muted"}>{label}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

function MainTabs() {
  const copy = useCopy();
  const labels = { Home: copy.home, Learn: copy.learn, Market: copy.market, Work: copy.work, Profile: copy.profile };
  return <Tabs.Navigator tabBar={(props) => <ModernTabBar {...props} />} screenOptions={({ route }) => ({ headerShown: false, tabBarLabel: labels[route.name] })}>
    <Tabs.Screen name="Home" component={HomeScreen} /><Tabs.Screen name="Learn" component={LearnTabScreen} /><Tabs.Screen name="Market" component={MarketTabScreen} /><Tabs.Screen name="Work" component={WorkTabScreen} /><Tabs.Screen name="Profile" component={ProfileScreen} />
  </Tabs.Navigator>;
}

export function RootNavigator() {
  const colors = usePalette();
  const restore = useAuthStore((state) => state.restore); const ready = useAuthStore((state) => state.ready);
  const [onboarding, setOnboarding] = useState<boolean | null>(null);
  useEffect(() => { void restore(); void SecureStore.getItemAsync(onboardingKey).then((value) => setOnboarding(value !== "yes")).catch(() => setOnboarding(false)); }, [restore]);
  if (!ready || onboarding === null) return <View style={[styles.loader, { backgroundColor: colors.background }]}><ActivityIndicator size="large" color={colors.primary} /></View>;
  return <Stack.Navigator initialRouteName={onboarding ? "Welcome" : "Tabs"} screenOptions={{ headerShown: false, animation: "slide_from_right", contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Screen name="Welcome" component={WelcomeScreen} />
    <Stack.Screen name="RecoverPassword" component={RecoverPasswordScreen} /><Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    <Stack.Screen name="Information" component={InformationScreen} /><Stack.Screen name="InformationDirectory" component={InformationDirectoryScreen} /><Stack.Screen name="Contact" component={ContactScreen} /><Stack.Screen name="CertificateVerify" component={CertificateVerifyScreen} />
    <Stack.Screen name="Contracts" component={ContractsScreen} /><Stack.Screen name="Uploads" component={UploadsScreen} /><Stack.Screen name="CourseReviews" component={CourseReviewsScreen} />
    <Stack.Screen name="ConsultantStudio" component={ConsultantStudioScreen} /><Stack.Screen name="ConsultantEditor" component={ConsultantEditorScreen} />
    <Stack.Screen name="FreelancerStudio" component={FreelancerStudioScreen} /><Stack.Screen name="FreelancerEditor" component={FreelancerEditorScreen} /><Stack.Screen name="GigEditor" component={GigEditorScreen} /><Stack.Screen name="JobsStudio" component={JobsStudioScreen} /><Stack.Screen name="JobEditor" component={JobEditorScreen} />
    <Stack.Screen name="Workspace" component={WorkspaceScreen} /><Stack.Screen name="WorkspaceDirectory" component={WorkspaceDirectoryScreen} />
    <Stack.Screen name="RoleApplication" component={RoleApplicationScreen} />
    <Stack.Screen name="AccountModes" component={AccountModesScreen} /><Stack.Screen name="AccountHistory" component={AccountHistoryScreen} />
    <Stack.Screen name="MediaViewer" component={MediaViewerScreen} options={{ presentation: "fullScreenModal" }} />
    <Stack.Screen name="Conversation" component={ConversationScreen} /><Stack.Screen name="Notifications" component={NotificationsScreen} /><Stack.Screen name="EditProfile" component={EditProfileScreen} />
    <Stack.Screen name="Gigs" component={GigsScreen} /><Stack.Screen name="GigDetail" component={GigDetailScreen} /><Stack.Screen name="Services" component={ServicesScreen} /><Stack.Screen name="ServiceDetail" component={ServiceDetailScreen} /><Stack.Screen name="Articles" component={ArticlesScreen} /><Stack.Screen name="ArticleDetail" component={ArticleDetailScreen} />
    <Stack.Screen name="Tabs" component={MainTabs} />
    <Stack.Screen name="PublicInformation" component={PublicInformationScreen} /><Stack.Screen name="Category" component={CategoryScreen} />
    <Stack.Screen name="Explore" component={ExploreHubScreen} /><Stack.Screen name="Search" component={GlobalSearchScreen} />
    <Stack.Screen name="Courses" component={CoursesScreen} /><Stack.Screen name="CourseDetail" component={CourseDetailScreen} /><Stack.Screen name="CoursePreview" component={CoursePreviewScreen} /><Stack.Screen name="CourseCheckout" component={CourseCheckoutScreen} /><Stack.Screen name="CoursePlayer" component={CoursePlayerScreen} />
    <Stack.Screen name="ShopsStudio" component={ShopsStudioScreen} /><Stack.Screen name="ShopEditor" component={ShopEditorScreen} /><Stack.Screen name="CourseManage" component={CourseManageScreen} />
    <Stack.Screen name="CertificatesWorkbench" component={CertificatesWorkbenchScreen} /><Stack.Screen name="Security" component={SecurityScreen} /><Stack.Screen name="SupportAgent" component={SupportAgentScreen} />
    <Stack.Screen name="Downloads" component={DownloadsScreen} /><Stack.Screen name="Referrals" component={ReferralsScreen} />
    <Stack.Screen name="People" component={PeopleScreen} /><Stack.Screen name="Connections" component={ConnectionsScreen} /><Stack.Screen name="PublicProfile" component={PublicProfileScreen} />
    <Stack.Screen name="Cart" component={CartScreen} /><Stack.Screen name="OrderResult" component={OrderResultScreen} /><Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
    <Stack.Screen name="Marketplace" component={MarketplaceScreen} /><Stack.Screen name="ProductDetail" component={ProductDetailScreen} /><Stack.Screen name="Checkout" component={CheckoutScreen} />
    <Stack.Screen name="Jobs" component={JobsScreen} /><Stack.Screen name="JobDetail" component={JobDetailScreen} /><Stack.Screen name="Freelancers" component={FreelancersScreen} /><Stack.Screen name="FreelancerProfile" component={FreelancerProfileScreen} /><Stack.Screen name="Businesses" component={BusinessesScreen} /><Stack.Screen name="BusinessDetail" component={BusinessDetailScreen} />
    <Stack.Screen name="AIStudio" component={AIStudioScreen} /><Stack.Screen name="Messages" component={MessagesScreen} /><Stack.Screen name="Wallet" component={WalletScreen} />
    <Stack.Screen name="CreatorDashboard" component={CreatorDashboardScreen} /><Stack.Screen name="SellerStudio" component={SellerStudioScreen} /><Stack.Screen name="InstructorStudio" component={InstructorStudioScreen} /><Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} /><Stack.Screen name="AdminOffers" component={AdminOffersScreen} />
    <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
    <Stack.Screen name="SupportSettings" component={SupportSettingsScreen} /><Stack.Screen name="Auth" component={AuthScreen} options={{ presentation: "modal" }} />
    <Stack.Screen name="AdminCatalog" component={AdminCatalogScreen} /><Stack.Screen name="AdminUser" component={AdminUserScreen} /><Stack.Screen name="AdminFinance" component={AdminFinanceScreen} /><Stack.Screen name="BlogEditor" component={BlogEditorScreen} />
    <Stack.Screen name="ProductEditor" component={ProductEditorScreen} /><Stack.Screen name="CourseEditor" component={CourseEditorScreen} />
  </Stack.Navigator>;
}

const styles = StyleSheet.create({ tabBar: { paddingTop: 5, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.surface, elevation: 12, shadowColor: "#0A2358", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: -3 } }, tabIcon: { width: 52, height: 34, borderRadius: 15, alignItems: "center", justifyContent: "center" }, loader: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background } });
