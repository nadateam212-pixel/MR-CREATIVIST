export type InformationSpec = { path: string; title: string; description: string; highlights: string[]; workflow?: string[]; primaryHref?: string; primaryLabel?: string; secondaryHref?: string; secondaryLabel?: string };
export const informationSpecs: InformationSpec[] = [
  {
    "title": "Earn by sharing courses, products, and consulting",
    "description": "Join the referral program, generate tracked links, attribute purchases, calculate commissions, and withdraw earnings.",
    "primaryHref": "/affiliate/register",
    "primaryLabel": "Join affiliate",
    "highlights": [
      "Unique referral links, click tracking, cookie attribution, and conversion reporting",
      "Course, product, subscription, and consulting commission sources",
      "Fraud checks, payout thresholds, wallet transactions, and withdrawal requests",
      "Affiliate dashboard with earnings, campaigns, reports, and promotional assets"
    ],
    "workflow": [
      "Create affiliate profile",
      "Generate referral link",
      "Share campaign",
      "Track conversion",
      "Withdraw commission"
    ],
    "path": "/affiliate"
  },
  {
    "title": "Frequently asked questions",
    "description": "Answers for learners, instructors, sellers, consultants, affiliates, payments, wallet withdrawals, and account security.",
    "primaryHref": "/help-center",
    "primaryLabel": "Help center",
    "highlights": [
      "Account, billing, course, marketplace, consulting, and affiliate categories",
      "Searchable help content, support ticket escalation, and contact links",
      "Refund, dispute, withdrawal, and certificate verification guidance",
      "Role-specific onboarding and platform policy answers"
    ],
    "path": "/faq"
  },
  {
    "title": "Help center",
    "description": "A searchable support hub for platform workflows, billing, technical issues, creator operations, and account security.",
    "primaryHref": "/contact",
    "primaryLabel": "Open ticket",
    "highlights": [
      "Knowledge base categories for learners, instructors, sellers, consultants, and affiliates",
      "Ticket creation, priority, attachments, staff replies, and resolution tracking",
      "FAQ management, chat support settings, and admin moderation",
      "Helpful article voting, related resources, and email notification hooks"
    ],
    "path": "/help-center"
  },
  {
    "title": "Find expert instructors",
    "description": "Explore instructors by expertise, rating, course count, student outcomes, and verified credentials.",
    "primaryHref": "/courses",
    "primaryLabel": "Browse courses",
    "highlights": [
      "Instructor profile cards with ratings, students, courses, and specialties",
      "Verified instructor badges, portfolio links, and social proof",
      "Course bundles, newest courses, and student review summaries",
      "Messaging, follow, and recommendation-ready discovery"
    ],
    "path": "/instructors"
  },
  {
    "title": "Privacy policy",
    "description": "Data practices for accounts, purchases, learning progress, consulting sessions, referrals, uploads, analytics, and integrations.",
    "primaryHref": "/terms",
    "primaryLabel": "Terms",
    "highlights": [
      "Collected data, processing purposes, retention, deletion, and export rights",
      "Payment, upload, email, analytics, AI, and webhook processors",
      "GDPR tooling, consent preferences, security controls, and audit logs",
      "Cookie usage for sessions, affiliate attribution, analytics, and preferences"
    ],
    "path": "/privacy"
  },
  {
    "title": "Refund policy",
    "description": "Refund rules for course enrollments, digital downloads, physical products, subscriptions, consulting sessions, and disputes.",
    "primaryHref": "/contact",
    "primaryLabel": "Contact support",
    "highlights": [
      "Course, product, consulting, and subscription refund windows",
      "Digital download exceptions, shipment returns, cancellations, and no-shows",
      "Wallet refunds, payment processor refunds, seller chargebacks, and disputes",
      "Support ticket workflow and admin financial review"
    ],
    "path": "/refund-policy"
  },
  {
    "title": "Discover marketplace sellers",
    "description": "Browse verified sellers, store categories, ratings, return policies, featured products, and customer trust signals.",
    "primaryHref": "/marketplace",
    "primaryLabel": "Browse marketplace",
    "highlights": [
      "Seller cards with revenue signals, product count, ratings, and verification",
      "Store policies, shipping coverage, and digital delivery badges",
      "Featured sellers, new sellers, category specialists, and hot stores",
      "Customer messaging and seller review summaries"
    ],
    "path": "/sellers"
  },
  {
    "title": "Terms of service",
    "description": "Platform terms covering accounts, courses, marketplace transactions, consulting sessions, affiliates, payouts, and acceptable use.",
    "primaryHref": "/privacy",
    "primaryLabel": "Privacy policy",
    "highlights": [
      "User, instructor, seller, consultant, affiliate, and admin responsibilities",
      "Content ownership, moderation, bans, disputes, and refunds",
      "Payment processing, commissions, wallet balances, taxes, and withdrawals",
      "API usage, security, service availability, and liability boundaries"
    ],
    "path": "/terms"
  },
  {
    "title": "Join the affiliate program",
    "description": "Apply for referral access with profile details, payout method, compliance agreement, and campaign preferences.",
    "primaryHref": "/register",
    "primaryLabel": "Create account",
    "highlights": [
      "Profile intake, traffic sources, campaign niches, and agreement acceptance",
      "Generated referral code, link builder, and promotional asset library",
      "Payout method setup and wallet activation",
      "Approval queue visibility for admins and affiliates"
    ],
    "path": "/affiliate/register"
  },
  {
    "title": "Your consulting session is scheduled",
    "description": "Confirmation, calendar, meeting link, payment receipt, reminders, and pre-session notes are ready.",
    "primaryHref": "/dashboard",
    "primaryLabel": "Open dashboard",
    "highlights": [
      "Session status, consultant details, topic, duration, and local time",
      "Calendar-ready session data and reminder notifications",
      "Payment receipt, wallet transaction, and cancellation policy",
      "Post-session rating, review, and consultant payout triggers"
    ],
    "path": "/consulting/success"
  }
];
