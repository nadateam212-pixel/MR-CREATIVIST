# Navigation map

- Welcome (first launch) -> Introduction -> Learn and create -> Get started -> Create account, sign in or Home. Authentication -> VerifyOtp; recovery -> ResetPassword.
- Home -> Explore hub, Search, notifications, courses, marketplace, jobs, freelancers, services, consulting, articles.
- Tabs -> Home, Learn, Market, Work, Profile.
- Work -> Jobs and applications, Freelancer discovery/profile/portfolio, creative service listing/request.
- Account -> Profile editing, account mode, messages/conversation, wallet, activity lists, creator dashboard, seller/instructor/freelancer studios, jobs studio, settings.
- CourseDetail -> CoursePlayer -> enrollment, curriculum, article/video, quizzes, assignment, completion. Paid enrollment uses native CourseCheckout and existing payment processing.
- Marketplace -> ProductDetail -> Cart -> Checkout -> OrderDetail. SellerStudio -> ProductEditor.
- InstructorStudio -> CourseEditor.
- Creator dashboard -> role tools -> WorkspaceDirectory -> Workspace (path registry). Admin dashboard -> Admin workspace console.
- FreelancerStudio -> FreelancerEditor, GigEditor. JobsStudio -> JobEditor.
- Services -> ServiceDetail booking request; Articles -> article detail.

React Navigation stack manages back navigation; the app declares a custom scheme and HTTPS prefix. All 172 current website page-file paths have native route aliases in src/navigation/websiteRoutes.ts, covered by a route mapping regression test. HTTPS app-link verification requires deployment and device testing.

- Profile portfolio images -> MediaViewer. Course details -> CourseReviews. Freelancer Studio -> Contracts. Instructor Studio -> Uploads. Help and information -> contact, policy pages, certificate verification, password recovery and reset.

- Admin dashboard -> catalog lists, relevant editors, individual user roles, applications, certificates and finance.
- Public information directory -> About, Pricing, Careers, Help and policies. Categories -> paginated filtered listings.
- Profile -> account verification, download assets, referrals, order receipts and public profile.

- Settings -> Security -> password recovery, email OTP policy and other active mobile sessions. Support -> AI assistant, messages and contact.
