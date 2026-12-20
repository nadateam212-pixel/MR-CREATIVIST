# Screen inventory

Statuses reflect source inspection and implemented route candidates. Native parity and live testing are tracked independently. Dynamic web paths remain explicit.

| Screen | Existing Route | User Role | Mobile Route | API Dependencies (source references / candidate) | Implementation Status |
|---|---|---|---|---|---|
| Admin / Account Applications | `/admin/account-applications` | Admin | AdminCatalog (applications) | /api/admin/account-applications, /api/admin/users/, /api/admin/users/bulk | Implemented (source; verification pending) |
| Admin / Affiliate | `/admin/affiliate` | Admin | Workspace (/admin/affiliate) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Backups | `/admin/backups` | Admin | Workspace (/admin/backups) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Blogs | `/admin/blogs` | Admin | AdminCatalog (blogs) / BlogEditor | /api/media/, /api/posts, /api/posts/, /api/upload | Implemented (source; verification pending) |
| Admin / Certificates | `/admin/certificates` | Admin | AdminCatalog (certificates) | /api/admin/certificates, /api/certificates/pdf | Implemented (source; verification pending) |
| Admin / Compliance | `/admin/compliance` | Admin | Workspace (/admin/compliance) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Consulting / Bookings | `/admin/consulting/bookings` | Admin | Workspace (/admin/consulting/bookings) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Consulting / Consultants | `/admin/consulting/consultants` | Admin | AdminCatalog (consulting) / ConsultantEditor | /api/admin/courses/, /api/consulting/, /api/media/ | Implemented (source; verification pending) |
| Admin / Courses / [Courseid] | `/admin/courses/[courseId]` | Admin | CourseEditor / CourseManage | /api/admin/, /api/admin/workspace, /api/workspace | Implemented (source; verification pending) |
| Admin / Courses | `/admin/courses` | Admin | AdminCatalog (courses) | /api/admin/courses/, /api/courses/, /api/media/ | Implemented (source; verification pending) |
| Admin / Dashboard | `/admin/dashboard` | Admin | AdminDashboard | /api/admin/[resource] | Implemented (source; verification pending) |
| Admin / Developer Tools | `/admin/developer-tools` | Admin | Workspace (/admin/developer-tools) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Earnings | `/admin/earnings` | Admin | AdminFinance | /api/admin/payments/ | Partial (earning-type filter and totals implemented; source and payee breakdown remains) |
| Admin / Email Campaigns | `/admin/email-campaigns` | Admin | Workspace (/admin/email-campaigns) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Freelancers | `/admin/freelancers` | Admin | AdminCatalog (freelancers) / FreelancerEditor | /api/admin/courses/, /api/admin/users/, /api/freelancers/, /api/gigs/ | Partial (freelancer profile editing; full gig moderation remains) |
| Admin / Health | `/admin/health` | Admin | Workspace (/admin/health) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Instructors | `/admin/instructors` | Admin | AdminCatalog (instructors) / AdminUser | /api/admin/users/ | Implemented (source; verification pending) |
| Admin / Jobs | `/admin/jobs` | Admin | AdminCatalog (jobs) / JobEditor | /api/exchange-rate, /api/jobs, /api/jobs/, /api/media/, /api/shops, /api/shops/, /api/upload | Implemented (source; verification pending) |
| Admin / Marketplace / Orders | `/admin/marketplace/orders` | Admin | Workspace (/admin/marketplace/orders) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Marketplace / Products | `/admin/marketplace/products` | Admin | AdminCatalog (products) / ProductEditor | /api/admin/courses/, /api/media/, /api/products/ | Implemented (source; verification pending) |
| Admin / Messages | `/admin/messages` | Admin | Messages | /api/messages, /api/social/follow | Implemented (source; verification pending) |
| Admin / Moderation | `/admin/moderation` | Admin | Workspace (/admin/moderation) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Notifications | `/admin/notifications` | Admin | Workspace (/admin/notifications) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Payments | `/admin/payments` | Admin | AdminFinance | /api/admin/payments, /api/admin/payments/, /api/admin/payments/balance, /api/admin/payments/send, /api/admin/payments/status, /api/getbalance/, /api/gettransactionstatus/, /api/intouchpay/callback, /api/requestdeposit/, /api/requestpayment/ | Implemented (source; verification pending) |
| Admin / Reports | `/admin/reports` | Admin | Workspace (/admin/reports) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Settings | `/admin/settings` | Admin | Workspace (/admin/settings) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Shops | `/admin/shops` | Admin | AdminCatalog (shops) / ShopEditor | /api/admin/courses/, /api/media/, /api/shops/ | Implemented (source; verification pending) |
| Admin / Support | `/admin/support` | Admin | Workspace (/admin/support) | /api/admin/workspace | Implemented (source; verification pending) |
| Admin / Users / [Userid] | `/admin/users/[userId]` | Admin | AdminUser | /api/admin/[resource] | Implemented (source; verification pending) |
| Admin / Users | `/admin/users` | Admin | AdminCatalog (users) / AdminUser | /api/admin/workspace | Implemented (source; verification pending) |
| Forgot Password | `/forgot-password` | Guest | RecoverPassword | /api/mobile/auth/recover | Implemented (source; verification pending) |
| Login | `/login` | Guest | Auth | /api/auth/login/start | Implemented (source; verification pending) |
| Register | `/register` | Guest | Auth | /api/auth/register | Implemented (source; verification pending) |
| Reset Password / [Token] | `/reset-password/[token]` | Guest | ResetPassword | /api/mobile/auth/reset | Implemented (source; verification pending) |
| Two Factor | `/two-factor` | Guest | VerifyOtp (login) | /api/mobile/auth/login; /api/mobile/auth/verify | Partial (email OTP and device security available; recovery codes and trusted-device policy remain) |
| Verify Email / [Token] | `/verify-email/[token]` | Guest | VerifyOtp | /api/mobile/auth/verify | Partial (email OTP; legacy token verification source unavailable) |
| Verify Otp | `/verify-otp` | Guest | VerifyOtp | /api/auth/verify | Implemented (source; verification pending) |
| Admin | `/admin` | Admin | AdminDashboard | /api/admin/[resource] | Implemented (source; verification pending) |
| Consultant / Earnings | `/consultant/earnings` | Consultant | Referrals (earnings) / Wallet | /api/mobile/referrals, /api/mobile/wallet | Implemented (source; verification pending) |
| Consultant | `/consultant` | Consultant | ConsultantStudio | /api/consulting?mine=1 | Implemented (source; verification pending) |
| Consultant / Profile | `/consultant/profile` | Consultant | ConsultantEditor | /api/consulting | Implemented (source; verification pending) |
| Consultant / Schedule | `/consultant/schedule` | Consultant | Workspace (/consultant/schedule) | /api/workspace | Implemented (source; verification pending) |
| Consultant / Sessions | `/consultant/sessions` | Consultant | Workspace (/consultant/sessions) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Account / Applications / [Role] | `/dashboard/account/applications/[role]` | Authenticated | RoleApplication | /api/account/roles | Partial (role-specific form and document links; native private document upload remains) |
| Dashboard / Achievements | `/dashboard/achievements` | Authenticated | Workspace (/dashboard/achievements) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Activity | `/dashboard/activity` | Authenticated | Workspace (/dashboard/activity) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Assignments | `/dashboard/assignments` | Authenticated | Workspace (/dashboard/assignments) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Certificates | `/dashboard/certificates` | Authenticated | AccountHistory(certificates) | /api/mobile/account | Implemented (source; verification pending) |
| Dashboard / Consulting Bookings | `/dashboard/consulting-bookings` | Authenticated | Workspace (/dashboard/consulting-bookings) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Downloads | `/dashboard/downloads` | Authenticated | Downloads | /api/certificates/pdf, /api/getbalance/, /api/gettransactionstatus/, /api/intouchpay/callback, /api/requestdeposit/, /api/requestpayment/ | Implemented (source; verification pending) |
| Dashboard / Earnings | `/dashboard/earnings` | Authenticated | Wallet / Referrals | /api/mobile/wallet | Implemented (source; verification pending) |
| Dashboard / Learning / [Courseid] / Assignment / [Assignmentid] | `/dashboard/learning/[courseId]/assignment/[assignmentId]` | Authenticated | CoursePlayer (assignment) | /api/courses/[courseId]/assignments; /api/courses/[courseId]/progress | Implemented (source; verification pending) |
| Dashboard / Learning / [Courseid] | `/dashboard/learning/[courseId]` | Authenticated | CoursePlayer | /api/mobile/learning/[courseId]; /api/courses/[courseId]/progress | Implemented (source; verification pending) |
| Dashboard / Learning / [Courseid] / Quiz / [Quizid] | `/dashboard/learning/[courseId]/quiz/[quizId]` | Authenticated | CoursePlayer (quiz) | /api/courses/[courseId]/quiz; /api/courses/[courseId]/progress | Implemented (source; verification pending) |
| Dashboard / My Courses | `/dashboard/my-courses` | Authenticated | AccountHistory(enrollments) | /api/mobile/account | Implemented (source; verification pending) |
| Dashboard / Orders | `/dashboard/orders` | Authenticated | AccountHistory(orders) | /api/mobile/account | Implemented (source; verification pending) |
| Dashboard | `/dashboard` | Authenticated | CreatorDashboard | /api/exchange-rate, /api/getbalance/, /api/gettransactionstatus/, /api/intouchpay/callback, /api/requestdeposit/, /api/requestpayment/ | Implemented (source; verification pending) |
| Dashboard / Payment Methods | `/dashboard/payment-methods` | Authenticated | Workspace (/dashboard/payment-methods) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Quiz Results | `/dashboard/quiz-results` | Authenticated | Workspace (/dashboard/quiz-results) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Recommendations | `/dashboard/recommendations` | Authenticated | Workspace (/dashboard/recommendations) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Referrals | `/dashboard/referrals` | Authenticated | Referrals | /api/getbalance/, /api/gettransactionstatus/, /api/intouchpay/callback, /api/requestdeposit/, /api/requestpayment/, /api/wallet | Implemented (source; verification pending) |
| Dashboard / Security | `/dashboard/security` | Authenticated | Security | /api/mobile/security | Implemented (source; verification pending) |
| Dashboard / Subscriptions | `/dashboard/subscriptions` | Authenticated | Workspace (/dashboard/subscriptions) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Support | `/dashboard/support` | Authenticated | Workspace (/dashboard/support) | /api/workspace | Implemented (source; verification pending) |
| Dashboard / Wallet | `/dashboard/wallet` | Authenticated | Wallet | /api/exchange-rate, /api/getbalance/, /api/gettransactionstatus/, /api/intouchpay/callback, /api/requestdeposit/, /api/requestpayment/, /api/wallet | Implemented (source; verification pending) |
| Dashboard / Wishlist | `/dashboard/wishlist` | Authenticated | Workspace (/dashboard/wishlist) | /api/workspace | Implemented (source; verification pending) |
| Freelancer / Contracts | `/freelancer/contracts` | Freelancer | Contracts | /api/mobile/contracts | Implemented (source; verification pending) |
| Freelancer / Earnings | `/freelancer/earnings` | Freelancer | Referrals (earnings) / Wallet | /api/mobile/referrals, /api/mobile/wallet | Implemented (source; verification pending) |
| Freelancer / Gigs | `/freelancer/gigs` | Freelancer | FreelancerStudio / GigEditor | /api/gigs; /api/mobile/upload | Implemented (source; verification pending) |
| Freelancer | `/freelancer` | Freelancer | FreelancerStudio | /api/gigs?all=true; /api/freelancers?mine=1 | Implemented (source; verification pending) |
| Freelancer / Portfolio | `/freelancer/portfolio` | Freelancer | FreelancerEditor (portfolio) | /api/freelancers | Implemented (source; verification pending) |
| Freelancer / Profile | `/freelancer/profile` | Freelancer | FreelancerEditor | /api/freelancers | Implemented (source; verification pending) |
| Instructor / Affiliates | `/instructor/affiliates` | Instructor | Workspace (/instructor/affiliates) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Announcements | `/instructor/announcements` | Instructor | Workspace (/instructor/announcements) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Assignments | `/instructor/assignments` | Instructor | Workspace (/instructor/assignments) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Certificates | `/instructor/certificates` | Instructor | CertificatesWorkbench | /api/mobile/certificates | Implemented (source; verification pending) |
| Instructor / Co Instructors | `/instructor/co-instructors` | Instructor | Workspace (/instructor/co-instructors) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Coupons | `/instructor/coupons` | Instructor | Workspace (/instructor/coupons) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Courses / [Courseid] / Analytics | `/instructor/courses/[courseId]/analytics` | Instructor | CourseManage (analytics) | /api/courses/, /api/exchange-rate | Implemented (source; verification pending) |
| Instructor / Courses / [Courseid] / Curriculum | `/instructor/courses/[courseId]/curriculum` | Instructor | CourseEditor | /api/courses/[courseId] | Implemented (source; verification pending) |
| Instructor / Courses / [Courseid] / Edit | `/instructor/courses/[courseId]/edit` | Instructor | CourseEditor | /api/ai-tools/course, /api/courses, /api/courses/, /api/upload | Implemented (source; verification pending) |
| Instructor / Courses / [Courseid] / Quizzes | `/instructor/courses/[courseId]/quizzes` | Instructor | CourseManage (quizzes) | /api/admin/, /api/admin/workspace, /api/workspace | Implemented (source; verification pending) |
| Instructor / Courses / [Courseid] / Students | `/instructor/courses/[courseId]/students` | Instructor | CourseManage (students) | /api/admin/courses/ | Implemented (source; verification pending) |
| Instructor / Courses / Create | `/instructor/courses/create` | Instructor | CourseEditor | /api/ai-tools/course, /api/courses, /api/courses/, /api/upload | Implemented (source; verification pending) |
| Instructor / Courses | `/instructor/courses` | Instructor | InstructorStudio | /api/mobile/studio/instructor | Implemented (source; verification pending) |
| Instructor / Earnings | `/instructor/earnings` | Instructor | Referrals (earnings) / Wallet | /api/mobile/referrals, /api/mobile/wallet | Implemented (source; verification pending) |
| Instructor / Imports | `/instructor/imports` | Instructor | Workspace (/instructor/imports) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Live Classes | `/instructor/live-classes` | Instructor | Workspace (/instructor/live-classes) | /api/workspace | Implemented (source; verification pending) |
| Instructor | `/instructor` | Instructor | InstructorStudio | /api/mobile/studio/instructor | Implemented (source; verification pending) |
| Instructor / Payouts | `/instructor/payouts` | Instructor | Workspace (/instructor/payouts) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Reports | `/instructor/reports` | Instructor | Workspace (/instructor/reports) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Resources | `/instructor/resources` | Instructor | Uploads | /api/mobile/upload | Partial (image upload/list/open; broader document workflows remain) |
| Instructor / Reviews | `/instructor/reviews` | Instructor | Workspace (/instructor/reviews) | /api/workspace | Implemented (source; verification pending) |
| Instructor / Students | `/instructor/students` | Instructor | Workspace (/instructor/students) | /api/workspace | Implemented (source; verification pending) |
| Messages / [Userid] | `/messages/[userId]` | Authenticated | Conversation | /api/messages, /api/social/follow | Implemented (source; verification pending) |
| Messages | `/messages` | Authenticated | Messages | /api/messages, /api/social/follow | Implemented (source; verification pending) |
| Notifications | `/notifications` | Authenticated | Notifications | /api/notifications | Implemented (source; verification pending) |
| Profile / [Userid] | `/profile/[userId]` | Authenticated | PublicProfile | /api/media/, /api/social/follow | Implemented (source; verification pending) |
| Profile / Edit | `/profile/edit` | Authenticated | EditProfile | /api/admin/, /api/admin/workspace, /api/workspace | Implemented (source; verification pending) |
| Profile | `/profile` | Authenticated | Profile | /api/exchange-rate, /api/media/, /api/profile/verify | Implemented (source; verification pending) |
| Profile / Settings | `/profile/settings` | Authenticated | SupportSettings | /api/admin/, /api/admin/workspace, /api/workspace | Implemented (source; verification pending) |
| Seller / Analytics | `/seller/analytics` | Seller | Workspace (/seller/analytics) | /api/workspace | Implemented (source; verification pending) |
| Seller / Api | `/seller/api` | Seller | Workspace (/seller/api) | /api/workspace | Implemented (source; verification pending) |
| Seller / Coupons | `/seller/coupons` | Seller | Workspace (/seller/coupons) | /api/workspace | Implemented (source; verification pending) |
| Seller / Customers | `/seller/customers` | Seller | Workspace (/seller/customers) | /api/workspace | Implemented (source; verification pending) |
| Seller / Digital Downloads | `/seller/digital-downloads` | Seller | Workspace (/seller/digital-downloads) | /api/workspace | Implemented (source; verification pending) |
| Seller / Disputes | `/seller/disputes` | Seller | Workspace (/seller/disputes) | /api/workspace | Implemented (source; verification pending) |
| Seller / Inventory | `/seller/inventory` | Seller | Workspace (/seller/inventory) | /api/workspace | Implemented (source; verification pending) |
| Seller / Orders | `/seller/orders` | Seller | Workspace (/seller/orders) | /api/workspace | Implemented (source; verification pending) |
| Seller | `/seller` | Seller | SellerStudio | /api/mobile/studio/seller | Implemented (source; verification pending) |
| Seller / Payouts | `/seller/payouts` | Seller | Referrals (earnings) / Wallet | /api/mobile/referrals, /api/mobile/wallet | Implemented (source; verification pending) |
| Seller / Products / [Productid] / Edit | `/seller/products/[productId]/edit` | Seller | ProductEditor | /api/ai-tools/course, /api/ai/course-quiz, /api/courses, /api/courses/, /api/products, /api/products/, /api/upload | Implemented (source; verification pending) |
| Seller / Products / Create | `/seller/products/create` | Seller | ProductEditor | /api/ai-tools/course, /api/ai/course-quiz, /api/courses, /api/courses/, /api/products, /api/products/, /api/upload | Implemented (source; verification pending) |
| Seller / Products | `/seller/products` | Seller | SellerStudio | /api/mobile/studio/seller | Implemented (source; verification pending) |
| Seller / Returns | `/seller/returns` | Seller | Workspace (/seller/returns) | /api/workspace | Implemented (source; verification pending) |
| Seller / Reviews | `/seller/reviews` | Seller | Workspace (/seller/reviews) | /api/workspace | Implemented (source; verification pending) |
| Seller / Settings | `/seller/settings` | Seller | Workspace (/seller/settings) | /api/workspace | Implemented (source; verification pending) |
| Seller / Shop | `/seller/shop` | Seller | ShopsStudio / ShopEditor | /api/exchange-rate, /api/jobs, /api/jobs/, /api/media/, /api/shops, /api/shops/, /api/upload | Implemented (source; verification pending) |
| Settings | `/settings` | Authenticated | SupportSettings | /api/exchange-rate, /api/profile, /api/upload | Implemented (source; verification pending) |
| Studio / Jobs | `/studio/jobs` | Authenticated | JobsStudio / JobEditor | /api/jobs | Implemented (source; verification pending) |
| Studio | `/studio` | Authenticated | CreatorDashboard | /api/mobile/dashboard | Implemented (source; verification pending) |
| User | `/user` | Authenticated | Tabs / Profile | /api/mobile/auth/me | Implemented (source; verification pending) |
| About | `/about` | Public | PublicInformation (about) | Server-rendered / inspect workflow | Implemented (source; verification pending) |
| Affiliate | `/affiliate` | Public | Information / Referrals | /api/mobile/referrals | Partial (real referral account and share link; campaign and click management remain) |
| Affiliate / Register | `/affiliate/register` | Public | Referrals | /api/mobile/referrals | Partial (real referral account and share link; campaign and click management remain) |
| Ai Tools | `/ai-tools` | Public | AIStudio | /api/ai-tools/, /api/exchange-rate | Implemented (source; verification pending) |
| Blog / [Slug] | `/blog/[slug]` | Public | ArticleDetail | /api/media/ | Implemented (source; verification pending) |
| Blog / Category / [Slug] | `/blog/category/[slug]` | Public | Category (blog) | /api/blog | Implemented (source; verification pending) |
| Blog | `/blog` | Public | Articles | /api/media/ | Implemented (source; verification pending) |
| Business Directory / [Slug] | `/business-directory/[slug]` | Public | BusinessDetail | /api/media/ | Implemented (source; verification pending) |
| Business Directory | `/business-directory` | Public | Businesses | /api/exchange-rate, /api/jobs, /api/jobs/, /api/media/, /api/shops, /api/shops/, /api/upload | Implemented (source; verification pending) |
| Career Opportunities | `/career-opportunities` | Public | PublicInformation (career-opportunities) | Server-rendered / inspect workflow | Implemented (source; verification pending) |
| Certificates / Verify / [Code] | `/certificates/verify/[code]` | Public | CertificateVerify | /api/certificates/verify | Implemented (source; verification pending) |
| Consulting / [Slug] / Book | `/consulting/[slug]/book` | Public | ServiceDetail (booking) | /api/consulting/bookings | Implemented (source; verification pending) |
| Consulting / [Slug] | `/consulting/[slug]` | Public | ServiceDetail | /api/media/ | Implemented (source; verification pending) |
| Consulting / Book / [Id] | `/consulting/book/[id]` | Public | ServiceDetail (booking) | /api/consulting/bookings | Implemented (source; verification pending) |
| Consulting | `/consulting` | Public | Services | /api/consulting/bookings, /api/media/ | Implemented (source; verification pending) |
| Consulting / Success | `/consulting/success` | Public | Information | Existing static content | Implemented (source; verification pending) |
| Contact | `/contact` | Public | Contact | /api/contact | Implemented (source; verification pending) |
| Courses / [Slug] / Curriculum | `/courses/[slug]/curriculum` | Public | CourseDetail (curriculum) | /api/courses/[courseId] | Implemented (source; verification pending) |
| Courses / [Slug] / Enroll | `/courses/[slug]/enroll` | Public | CourseCheckout | /api/mobile/learning; /api/courses/[courseId]/enroll | Implemented (source; verification pending) |
| Courses / [Slug] | `/courses/[slug]` | Public | CourseDetail | /api/certificates/pdf, /api/courses/, /api/enrollments, /api/media/ | Implemented (source; verification pending) |
| Courses / [Slug] / Preview | `/courses/[slug]/preview` | Public | CoursePreview | /api/courses | Implemented (source; verification pending) |
| Courses / [Slug] / Reviews | `/courses/[slug]/reviews` | Public | CourseReviews | /api/courses/[courseId]/engagement | Implemented (source; verification pending) |
| Courses / Categories / [Slug] | `/courses/categories/[slug]` | Public | Category (course) | /api/courses | Implemented (source; verification pending) |
| Courses | `/courses` | Public | Courses | /api/exchange-rate, /api/media/ | Implemented (source; verification pending) |
| Faq | `/faq` | Public | Information | Existing static content | Implemented (source; verification pending) |
| Freelancers / [Slug] | `/freelancers/[slug]` | Public | FreelancerProfile | /api/media/ | Implemented (source; verification pending) |
| Freelancers | `/freelancers` | Public | Freelancers | /api/exchange-rate, /api/media/ | Implemented (source; verification pending) |
| Help Center / [Slug] | `/help-center/[slug]` | Public | PublicInformation (help-article) | Server-rendered / inspect workflow | Partial (support navigation; article body source unavailable) |
| Help Center | `/help-center` | Public | Information | Existing static content | Implemented (source; verification pending) |
| Instructors / [Id] | `/instructors/[id]` | Public | PublicProfile | Server-rendered / inspect workflow | Implemented (source; verification pending) |
| Instructors | `/instructors` | Public | People (instructor) | Existing content and web destination | Implemented (source; verification pending) |
| Jobs / [Slug] | `/jobs/[slug]` | Public | JobDetail | /api/exchange-rate, /api/jobs, /api/jobs/, /api/media/, /api/shops, /api/shops/, /api/upload | Implemented (source; verification pending) |
| Jobs | `/jobs` | Public | Jobs | /api/exchange-rate, /api/jobs, /api/jobs/, /api/media/, /api/shops, /api/shops/, /api/upload | Implemented (source; verification pending) |
| Marketplace / Cart | `/marketplace/cart` | Public | Cart | /api/exchange-rate, /api/media/, /api/orders, /api/profile, /api/wallet | Implemented (source; verification pending) |
| Marketplace / Categories / [Slug] | `/marketplace/categories/[slug]` | Public | Category (product) | /api/marketplace | Implemented (source; verification pending) |
| Marketplace / Checkout | `/marketplace/checkout` | Public | Cart / Checkout | /api/exchange-rate, /api/media/, /api/orders, /api/profile, /api/wallet | Implemented (source; verification pending) |
| Marketplace / Orders / [Id] | `/marketplace/orders/[id]` | Public | OrderDetail | /api/marketplace | Implemented (source; verification pending) |
| Marketplace | `/marketplace` | Public | Marketplace | /api/exchange-rate, /api/media/ | Implemented (source; verification pending) |
| Marketplace / Product / [Slug] / Buy | `/marketplace/product/[slug]/buy` | Public | Checkout | /api/exchange-rate, /api/media/, /api/orders, /api/profile, /api/wallet | Implemented (source; verification pending) |
| Marketplace / Product / [Slug] | `/marketplace/product/[slug]` | Public | ProductDetail | /api/exchange-rate, /api/media/ | Implemented (source; verification pending) |
| Home | `/` | Public | Tabs / Home | /api/exchange-rate, /api/media/ | Implemented (source; verification pending) |
| Pricing | `/pricing` | Public | PublicInformation (pricing) | /api/exchange-rate | Implemented (source; verification pending) |
| Privacy | `/privacy` | Public | Information | Existing static content | Implemented (source; verification pending) |
| Refund Policy | `/refund-policy` | Public | Information | Existing static content | Implemented (source; verification pending) |
| Search | `/search` | Public | Search | /api/search | Implemented (source; verification pending) |
| Sellers / [Id] | `/sellers/[id]` | Public | PublicProfile | Server-rendered / inspect workflow | Implemented (source; verification pending) |
| Sellers | `/sellers` | Public | People (seller) | Existing content and web destination | Implemented (source; verification pending) |
| Shop | `/shop` | Public | Businesses | Server-rendered / inspect workflow | Implemented (source; verification pending) |
| Support | `/support` | Public | SupportAgent / Contact | /api/ai-tools/text, /api/contact | Implemented (source; verification pending) |
| Terms | `/terms` | Public | Information | Existing static content | Implemented (source; verification pending) |

| Admin / Home offers | `/admin/offers` | Admin | AdminOffers | /api/home-offers | Implemented (source; verification pending) |

## Mobile-only screens

| Screen | Mobile route | Status |
|---|---|---|
| Welcome and appearance | Welcome | Implemented |
| Creative services | Gigs | Implemented |
| Service request | GigDetail | Implemented |
| Account mode | AccountModes | Implemented |
| Record directory | WorkspaceDirectory | Implemented |
| Native listing editor | GigEditor | Implemented |
| Job posting form | JobEditor | Implemented |

A shared Workspace screen preserves the record operations actually implemented by StandardWorkspacePage; its descriptive tags do not imply specialized business operations beyond that service. An admin Workspace invokes the existing administrative console endpoint.
