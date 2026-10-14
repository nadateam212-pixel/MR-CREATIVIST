import type { NavigatorScreenParams } from "@react-navigation/native";

export type TabParamList = { Home: undefined; Learn: undefined; Market: undefined; Work: undefined; Profile: undefined };
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Explore: undefined; Search: undefined; Courses: undefined; CourseDetail: { id: string };
  CoursePlayer: { id: string; lesson?: number }; Marketplace: undefined; ProductDetail: { id: string };
  Checkout: { id: string }; Jobs: undefined; JobDetail: { id: string }; Freelancers: undefined;
  FreelancerProfile: { id: string }; Businesses: undefined; BusinessDetail: { id: string };
  AIStudio: undefined; Messages: undefined; Wallet: undefined; CreatorDashboard: undefined;
  SellerStudio: undefined; InstructorStudio: undefined; AdminDashboard: undefined;
  SupportSettings: undefined; Auth: { mode?: "login" | "register" } | undefined;
  ProductEditor: { id?: string }; CourseEditor: { id?: string };
};
