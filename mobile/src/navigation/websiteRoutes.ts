import type { RootStackParamList } from "./types";

type WebsiteTarget = { name: keyof RootStackParamList; params?: Record<string, unknown> };
const staticRoutes: Record<string, WebsiteTarget> = {
  "/admin/offers": { name: "AdminOffers" },
  "/admin/account-applications": {
    "name": "AdminCatalog",
    "params": {
      "resource": "applications"
    }
  },
  "/admin/affiliate": {
    "name": "Workspace",
    "params": {
      "path": "/admin/affiliate"
    }
  },
  "/admin/backups": {
    "name": "Workspace",
    "params": {
      "path": "/admin/backups"
    }
  },
  "/admin/blogs": {
    "name": "AdminCatalog",
    "params": {
      "resource": "blogs"
    }
  },
  "/admin/certificates": {
    "name": "AdminCatalog",
    "params": {
      "resource": "certificates"
    }
  },
  "/admin/compliance": {
    "name": "Workspace",
    "params": {
      "path": "/admin/compliance"
    }
  },
  "/admin/consulting/bookings": {
    "name": "Workspace",
    "params": {
      "path": "/admin/consulting/bookings"
    }
  },
  "/admin/consulting/consultants": {
    "name": "AdminCatalog",
    "params": {
      "resource": "consulting"
    }
  },
  "/admin/courses": {
    "name": "AdminCatalog",
    "params": {
      "resource": "courses"
    }
  },
  "/admin/dashboard": {
    "name": "AdminDashboard"
  },
  "/admin/developer-tools": {
    "name": "Workspace",
    "params": {
      "path": "/admin/developer-tools"
    }
  },
  "/admin/earnings": {
    "name": "AdminFinance",
    "params": {
      "earnings": true
    }
  },
  "/admin/email-campaigns": {
    "name": "Workspace",
    "params": {
      "path": "/admin/email-campaigns"
    }
  },
  "/admin/freelancers": {
    "name": "AdminCatalog",
    "params": {
      "resource": "freelancers"
    }
  },
  "/admin/health": {
    "name": "Workspace",
    "params": {
      "path": "/admin/health"
    }
  },
  "/admin/instructors": {
    "name": "AdminCatalog",
    "params": {
      "resource": "instructors"
    }
  },
  "/admin/jobs": {
    "name": "AdminCatalog",
    "params": {
      "resource": "jobs"
    }
  },
  "/admin/marketplace/orders": {
    "name": "Workspace",
    "params": {
      "path": "/admin/marketplace/orders"
    }
  },
  "/admin/marketplace/products": {
    "name": "AdminCatalog",
    "params": {
      "resource": "products"
    }
  },
  "/admin/messages": {
    "name": "Messages"
  },
  "/admin/moderation": {
    "name": "Workspace",
    "params": {
      "path": "/admin/moderation"
    }
  },
  "/admin/notifications": {
    "name": "Workspace",
    "params": {
      "path": "/admin/notifications"
    }
  },
  "/admin/payments": {
    "name": "AdminFinance"
  },
  "/admin/reports": {
    "name": "Workspace",
    "params": {
      "path": "/admin/reports"
    }
  },
  "/admin/settings": {
    "name": "Workspace",
    "params": {
      "path": "/admin/settings"
    }
  },
  "/admin/shops": {
    "name": "AdminCatalog",
    "params": {
      "resource": "shops"
    }
  },
  "/admin/support": {
    "name": "Workspace",
    "params": {
      "path": "/admin/support"
    }
  },
  "/admin/users": {
    "name": "AdminCatalog",
    "params": {
      "resource": "users"
    }
  },
  "/forgot-password": {
    "name": "RecoverPassword"
  },
  "/login": {
    "name": "Auth",
    "params": {
      "mode": "login"
    }
  },
  "/register": {
    "name": "Auth",
    "params": {
      "mode": "register"
    }
  },
  "/two-factor": {
    "name": "VerifyOtp",
    "params": {
      "purpose": "login"
    }
  },
  "/verify-otp": {
    "name": "VerifyOtp"
  },
  "/admin": {
    "name": "AdminDashboard"
  },
  "/consultant/earnings": {
    "name": "Referrals",
    "params": { "earnings": true }
  },
  "/consultant": {
    "name": "ConsultantStudio"
  },
  "/consultant/profile": {
    "name": "ConsultantStudio"
  },
  "/consultant/schedule": {
    "name": "Workspace",
    "params": {
      "path": "/consultant/schedule"
    }
  },
  "/consultant/sessions": {
    "name": "Workspace",
    "params": {
      "path": "/consultant/sessions"
    }
  },
  "/dashboard/achievements": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/achievements"
    }
  },
  "/dashboard/activity": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/activity"
    }
  },
  "/dashboard/assignments": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/assignments"
    }
  },
  "/dashboard/certificates": {
    "name": "AccountHistory",
    "params": {
      "kind": "certificates"
    }
  },
  "/dashboard/consulting-bookings": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/consulting-bookings"
    }
  },
  "/dashboard/downloads": {
    "name": "Downloads"
  },
  "/dashboard/earnings": {
    "name": "Referrals"
  },
  "/dashboard/my-courses": {
    "name": "AccountHistory",
    "params": {
      "kind": "enrollments"
    }
  },
  "/dashboard/orders": {
    "name": "AccountHistory",
    "params": {
      "kind": "orders"
    }
  },
  "/dashboard": {
    "name": "CreatorDashboard"
  },
  "/dashboard/payment-methods": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/payment-methods"
    }
  },
  "/dashboard/quiz-results": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/quiz-results"
    }
  },
  "/dashboard/recommendations": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/recommendations"
    }
  },
  "/dashboard/referrals": {
    "name": "Referrals"
  },
  "/dashboard/security": {
    "name": "Security"
  },
  "/dashboard/subscriptions": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/subscriptions"
    }
  },
  "/dashboard/support": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/support"
    }
  },
  "/dashboard/wallet": {
    "name": "Wallet"
  },
  "/dashboard/wishlist": {
    "name": "Workspace",
    "params": {
      "path": "/dashboard/wishlist"
    }
  },
  "/freelancer/contracts": {
    "name": "Contracts"
  },
  "/freelancer/earnings": {
    "name": "Referrals",
    "params": { "earnings": true }
  },
  "/freelancer/gigs": {
    "name": "FreelancerStudio"
  },
  "/freelancer": {
    "name": "FreelancerStudio"
  },
  "/freelancer/portfolio": {
    "name": "FreelancerEditor"
  },
  "/freelancer/profile": {
    "name": "FreelancerEditor"
  },
  "/instructor/affiliates": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/affiliates"
    }
  },
  "/instructor/announcements": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/announcements"
    }
  },
  "/instructor/assignments": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/assignments"
    }
  },
  "/instructor/certificates": {
    "name": "CertificatesWorkbench"
  },
  "/instructor/co-instructors": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/co-instructors"
    }
  },
  "/instructor/coupons": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/coupons"
    }
  },
  "/instructor/courses/create": {
    "name": "CourseEditor",
    "params": {}
  },
  "/instructor/courses": {
    "name": "InstructorStudio"
  },
  "/instructor/earnings": {
    "name": "Referrals",
    "params": { "earnings": true }
  },
  "/instructor/imports": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/imports"
    }
  },
  "/instructor/live-classes": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/live-classes"
    }
  },
  "/instructor": {
    "name": "InstructorStudio"
  },
  "/instructor/payouts": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/payouts"
    }
  },
  "/instructor/reports": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/reports"
    }
  },
  "/instructor/resources": {
    "name": "Uploads"
  },
  "/instructor/reviews": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/reviews"
    }
  },
  "/instructor/students": {
    "name": "Workspace",
    "params": {
      "path": "/instructor/students"
    }
  },
  "/messages": {
    "name": "Messages"
  },
  "/notifications": {
    "name": "Notifications"
  },
  "/profile/edit": {
    "name": "EditProfile"
  },
  "/profile": {
    "name": "Tabs",
    "params": {
      "screen": "Profile"
    }
  },
  "/profile/settings": {
    "name": "SupportSettings"
  },
  "/seller/analytics": {
    "name": "Workspace",
    "params": {
      "path": "/seller/analytics"
    }
  },
  "/seller/api": {
    "name": "Workspace",
    "params": {
      "path": "/seller/api"
    }
  },
  "/seller/coupons": {
    "name": "Workspace",
    "params": {
      "path": "/seller/coupons"
    }
  },
  "/seller/customers": {
    "name": "Workspace",
    "params": {
      "path": "/seller/customers"
    }
  },
  "/seller/digital-downloads": {
    "name": "Workspace",
    "params": {
      "path": "/seller/digital-downloads"
    }
  },
  "/seller/disputes": {
    "name": "Workspace",
    "params": {
      "path": "/seller/disputes"
    }
  },
  "/seller/inventory": {
    "name": "Workspace",
    "params": {
      "path": "/seller/inventory"
    }
  },
  "/seller/orders": {
    "name": "Workspace",
    "params": {
      "path": "/seller/orders"
    }
  },
  "/seller": {
    "name": "SellerStudio"
  },
  "/seller/payouts": {
    "name": "Referrals",
    "params": { "earnings": true }
  },
  "/seller/products/create": {
    "name": "ProductEditor",
    "params": {}
  },
  "/seller/products": {
    "name": "SellerStudio"
  },
  "/seller/returns": {
    "name": "Workspace",
    "params": {
      "path": "/seller/returns"
    }
  },
  "/seller/reviews": {
    "name": "Workspace",
    "params": {
      "path": "/seller/reviews"
    }
  },
  "/seller/settings": {
    "name": "Workspace",
    "params": {
      "path": "/seller/settings"
    }
  },
  "/seller/shop": {
    "name": "ShopsStudio"
  },
  "/settings": {
    "name": "SupportSettings"
  },
  "/studio/jobs": {
    "name": "JobsStudio"
  },
  "/studio": {
    "name": "CreatorDashboard"
  },
  "/user": {
    "name": "Tabs",
    "params": {
      "screen": "Profile"
    }
  },
  "/about": {
    "name": "PublicInformation",
    "params": {
      "page": "about"
    }
  },
  "/affiliate": {
    "name": "Information",
    "params": {
      "path": "/affiliate"
    }
  },
  "/affiliate/register": {
    "name": "Referrals"
  },
  "/ai-tools": {
    "name": "AIStudio"
  },
  "/blog": {
    "name": "Articles"
  },
  "/business-directory": {
    "name": "Businesses"
  },
  "/career-opportunities": {
    "name": "PublicInformation",
    "params": {
      "page": "career-opportunities"
    }
  },
  "/consulting": {
    "name": "Services"
  },
  "/consulting/success": {
    "name": "Information",
    "params": {
      "path": "/consulting/success"
    }
  },
  "/contact": {
    "name": "Contact"
  },
  "/courses": {
    "name": "Courses"
  },
  "/faq": {
    "name": "Information",
    "params": {
      "path": "/faq"
    }
  },
  "/freelancers": {
    "name": "Freelancers"
  },
  "/help-center": {
    "name": "Information",
    "params": {
      "path": "/help-center"
    }
  },
  "/instructors": {
    "name": "People",
    "params": {
      "role": "instructor"
    }
  },
  "/jobs": {
    "name": "Jobs"
  },
  "/marketplace/cart": {
    "name": "Cart"
  },
  "/marketplace/checkout": {
    "name": "Cart"
  },
  "/marketplace": {
    "name": "Marketplace"
  },
  "/": {
    "name": "Tabs",
    "params": {
      "screen": "Home"
    }
  },
  "/pricing": {
    "name": "PublicInformation",
    "params": {
      "page": "pricing"
    }
  },
  "/privacy": {
    "name": "Information",
    "params": {
      "path": "/privacy"
    }
  },
  "/refund-policy": {
    "name": "Information",
    "params": {
      "path": "/refund-policy"
    }
  },
  "/search": {
    "name": "Search"
  },
  "/sellers": {
    "name": "People",
    "params": {
      "role": "seller"
    }
  },
  "/shop": {
    "name": "Businesses"
  },
  "/support": {
    "name": "SupportAgent"
  },
  "/terms": {
    "name": "Information",
    "params": {
      "path": "/terms"
    }
  }
};

const dynamicRoutes: { path: string; target: WebsiteTarget }[] = [
  {
    "path": "/dashboard/learning/[courseId]/assignment/[assignmentId]",
    "target": {
      "name": "CoursePlayer",
      "params": {
        "id": "$courseId"
      }
    }
  },
  {
    "path": "/dashboard/learning/[courseId]/quiz/[quizId]",
    "target": {
      "name": "CoursePlayer",
      "params": {
        "id": "$courseId"
      }
    }
  },
  {
    "path": "/instructor/courses/[courseId]/curriculum",
    "target": {
      "name": "CourseEditor",
      "params": {
        "id": "$courseId"
      }
    }
  },
  {
    "path": "/instructor/courses/[courseId]/analytics",
    "target": {
      "name": "CourseManage",
      "params": {
        "id": "$courseId",
        "section": "analytics"
      }
    }
  },
  {
    "path": "/instructor/courses/[courseId]/students",
    "target": {
      "name": "CourseManage",
      "params": {
        "id": "$courseId",
        "section": "students"
      }
    }
  },
  {
    "path": "/dashboard/account/applications/[role]",
    "target": {
      "name": "RoleApplication",
      "params": {
        "role": "$role"
      }
    }
  },
  {
    "path": "/instructor/courses/[courseId]/quizzes",
    "target": {
      "name": "CourseManage",
      "params": {
        "id": "$courseId",
        "section": "quizzes"
      }
    }
  },
  {
    "path": "/instructor/courses/[courseId]/edit",
    "target": {
      "name": "CourseEditor",
      "params": {
        "id": "$courseId"
      }
    }
  },
  {
    "path": "/seller/products/[productId]/edit",
    "target": {
      "name": "ProductEditor",
      "params": {
        "id": "$productId"
      }
    }
  },
  {
    "path": "/marketplace/product/[slug]/buy",
    "target": {
      "name": "Checkout",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/dashboard/learning/[courseId]",
    "target": {
      "name": "CoursePlayer",
      "params": {
        "id": "$courseId"
      }
    }
  },
  {
    "path": "/marketplace/categories/[slug]",
    "target": {
      "name": "Category",
      "params": {
        "kind": "product",
        "slug": "$slug"
      }
    }
  },
  {
    "path": "/certificates/verify/[code]",
    "target": {
      "name": "CertificateVerify",
      "params": {
        "code": "$code"
      }
    }
  },
  {
    "path": "/marketplace/product/[slug]",
    "target": {
      "name": "ProductDetail",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/business-directory/[slug]",
    "target": {
      "name": "BusinessDetail",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/courses/[slug]/curriculum",
    "target": {
      "name": "CourseDetail",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/courses/categories/[slug]",
    "target": {
      "name": "Category",
      "params": {
        "kind": "course",
        "slug": "$slug"
      }
    }
  },
  {
    "path": "/admin/courses/[courseId]",
    "target": {
      "name": "CourseEditor",
      "params": {
        "id": "$courseId"
      }
    }
  },
  {
    "path": "/marketplace/orders/[id]",
    "target": {
      "name": "OrderDetail",
      "params": {
        "id": "$id"
      }
    }
  },
  {
    "path": "/reset-password/[token]",
    "target": {
      "name": "ResetPassword",
      "params": {
        "token": "$token"
      }
    }
  },
  {
    "path": "/consulting/[slug]/book",
    "target": {
      "name": "ServiceDetail",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/courses/[slug]/preview",
    "target": {
      "name": "CoursePreview",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/courses/[slug]/reviews",
    "target": {
      "name": "CourseReviews",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/courses/[slug]/enroll",
    "target": {
      "name": "CourseCheckout",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/admin/users/[userId]",
    "target": {
      "name": "AdminUser",
      "params": {
        "id": "$userId"
      }
    }
  },
  {
    "path": "/verify-email/[token]",
    "target": {
      "name": "VerifyOtp",
      "params": {
        "purpose": "register"
      }
    }
  },
  {
    "path": "/blog/category/[slug]",
    "target": {
      "name": "Category",
      "params": {
        "kind": "blog",
        "slug": "$slug"
      }
    }
  },
  {
    "path": "/consulting/book/[id]",
    "target": {
      "name": "ServiceDetail",
      "params": {
        "id": "$id"
      }
    }
  },
  {
    "path": "/freelancers/[slug]",
    "target": {
      "name": "FreelancerProfile",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/help-center/[slug]",
    "target": {
      "name": "PublicInformation",
      "params": {
        "page": "help-article",
        "slug": "$slug"
      }
    }
  },
  {
    "path": "/messages/[userId]",
    "target": {
      "name": "Conversation",
      "params": {
        "userId": "$userId"
      }
    }
  },
  {
    "path": "/consulting/[slug]",
    "target": {
      "name": "ServiceDetail",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/profile/[userId]",
    "target": {
      "name": "PublicProfile",
      "params": {
        "id": "$userId"
      }
    }
  },
  {
    "path": "/instructors/[id]",
    "target": {
      "name": "PublicProfile",
      "params": {
        "id": "$id"
      }
    }
  },
  {
    "path": "/courses/[slug]",
    "target": {
      "name": "CourseDetail",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/sellers/[id]",
    "target": {
      "name": "PublicProfile",
      "params": {
        "id": "$id"
      }
    }
  },
  {
    "path": "/blog/[slug]",
    "target": {
      "name": "ArticleDetail",
      "params": {
        "id": "$slug"
      }
    }
  },
  {
    "path": "/jobs/[slug]",
    "target": {
      "name": "JobDetail",
      "params": {
        "id": "$slug"
      }
    }
  }
];

export function resolveWebsiteRoute(input: string): WebsiteTarget | undefined {
  const [pathname, query] = input.split("?", 2);
  const path = "/" + pathname.replace(/^\/+|\/+$/g, "");
  const direct = staticRoutes[path];
  if (direct) {
    if (direct.name === "Auth" && direct.params?.mode === "register") {
      const referral = new URLSearchParams(query).get("referral");
      return { ...direct, params: { ...direct.params, ...(referral ? { referral } : {}) } };
    }
    if (direct.name === "VerifyOtp") {
      const params = new URLSearchParams(query);
      const email = params.get("email");
      const mode = params.get("mode") ?? params.get("purpose");
      return { ...direct, params: { ...direct.params, ...(email ? { email } : {}), ...(mode === "login" || mode === "register" ? { purpose: mode } : {}) } };
    }
    return direct;
  }
  const parts = path.split("/");
  for (const entry of dynamicRoutes) {
    const pattern = entry.path.split("/");
    if (parts.length !== pattern.length) continue;
    const values: Record<string, string> = {};
    let matches = true;
    for (let index = 0; index < pattern.length; index++) {
      if (pattern[index].startsWith("[")) {
        try { values[pattern[index].slice(1, -1)] = decodeURIComponent(parts[index]); }
        catch { matches = false; break; }
      } else if (pattern[index] !== parts[index]) { matches = false; break; }
    }
    if (matches) return { name: entry.target.name, params: Object.fromEntries(Object.entries(entry.target.params ?? {}).map(([key, value]) => [key, typeof value === "string" && value.startsWith("$") ? values[value.slice(1)] : value])) };
  }
}
