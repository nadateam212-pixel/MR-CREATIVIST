export type WorkspaceSpec = { path: string; title: string; description: string; tags: string[]; role: string };

export const workspaceSpecs: WorkspaceSpec[] = [
  {
    "path": "/admin/affiliate",
    "title": "Affiliate management",
    "description": "Commission rates, click tracking, conversions, fraud detection, payouts, and campaign reports.",
    "tags": [
      "Commissions",
      "Fraud",
      "Payouts",
      "Reports"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/backups",
    "title": "Backup and restore",
    "description": "Automated backups, manual snapshots, restore checks, database optimization, and retention policies.",
    "tags": [
      "Snapshots",
      "Restore",
      "Retention",
      "Optimize"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/compliance",
    "title": "Compliance",
    "description": "GDPR data requests, exports, delete requests, legal documents, audit logs, and consent records.",
    "tags": [
      "GDPR",
      "Audit",
      "Legal",
      "Consent"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/consulting/bookings",
    "title": "Bookings",
    "description": "Booking queue, cancellations, reschedules, meeting links, billing status, and client satisfaction.",
    "tags": [
      "Calendar",
      "Billing",
      "Satisfaction"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/developer-tools",
    "title": "Developer tools",
    "description": "API tester, webhook logs, integration keys, event replay, rate limits, and platform diagnostics.",
    "tags": [
      "API tester",
      "Webhooks",
      "Keys",
      "Diagnostics"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/email-campaigns",
    "title": "Email campaign manager",
    "description": "Audience segments, templates, bulk campaigns, delivery analytics, and unsubscribe compliance.",
    "tags": [
      "Segments",
      "Templates",
      "Delivery",
      "Compliance"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/health",
    "title": "System health",
    "description": "Uptime, queue status, cache, database, webhooks, email delivery, logs, and error tracking.",
    "tags": [
      "Uptime",
      "Database",
      "Logs",
      "Server logs"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/marketplace/orders",
    "title": "Marketplace orders",
    "description": "Orders, disputes, refunds, payment reconciliation, seller payouts, and invoice operations.",
    "tags": [
      "Refunds",
      "Payouts",
      "Invoices"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/moderation",
    "title": "Content moderation",
    "description": "Course approvals, product approvals, consultant verification, review moderation, reports, and flags.",
    "tags": [
      "Courses",
      "Products",
      "Reviews",
      "Flags"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/notifications",
    "title": "Push notification manager",
    "description": "In-app, email, and push campaigns with targeting, scheduling, logs, and delivery metrics.",
    "tags": [
      "Push",
      "Email",
      "Targeting",
      "Logs"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/reports",
    "title": "Reports",
    "description": "Fraud signals, revenue forecasting, cohort analytics, affiliate performance, and system audits.",
    "tags": [
      "Forecasting",
      "Fraud",
      "Cohorts"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/settings",
    "title": "Platform settings",
    "description": "Feature flags, payment settings, email templates, legal content, webhooks, branding, and integrations.",
    "tags": [
      "Feature flags",
      "Webhooks",
      "Branding"
    ],
    "role": "admin"
  },
  {
    "path": "/admin/support",
    "title": "Support system",
    "description": "Tickets, staff assignment, priorities, knowledge base, FAQ, chat settings, and escalations.",
    "tags": [
      "Tickets",
      "FAQ",
      "Chat",
      "Escalations"
    ],
    "role": "admin"
  },
  {
    "path": "/consultant/schedule",
    "title": "Schedule",
    "description": "Availability calendar, timezone rules, Google Calendar sync, blocked dates, and session buffers.",
    "tags": [
      "Calendar",
      "Timezone",
      "Sync"
    ],
    "role": "consultant"
  },
  {
    "path": "/consultant/sessions",
    "title": "Sessions",
    "description": "Upcoming and past sessions, meeting links, notes, transcripts, ratings, and follow-up automation.",
    "tags": [
      "LiveKit",
      "Notes",
      "Transcripts"
    ],
    "role": "consultant"
  },
  {
    "path": "/dashboard/achievements",
    "title": "Achievements",
    "description": "Badges, streaks, certificates, milestones, points, and shareable learner accomplishments.",
    "tags": [
      "Badges",
      "Streaks",
      "Certificates",
      "Points"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/activity",
    "title": "Activity history",
    "description": "Account logins, course views, purchases, certificate shares, support updates, and security events.",
    "tags": [
      "Audit",
      "Security",
      "Learning",
      "Purchases"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/assignments",
    "title": "Assignment submissions",
    "description": "Submitted work, files, feedback, scores, grading status, and resubmission windows.",
    "tags": [
      "Files",
      "Feedback",
      "Grades",
      "Deadlines"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/consulting-bookings",
    "title": "Consulting bookings",
    "description": "Upcoming sessions, meeting links, notes, cancellations, reschedules, recordings, and reviews.",
    "tags": [
      "Sessions",
      "Calendar",
      "Meetings",
      "Reviews"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/payment-methods",
    "title": "Payment methods",
    "description": "Saved cards, PayPal, wallet preference, billing addresses, invoices, and payment security.",
    "tags": [
      "Cards",
      "PayPal",
      "Wallet",
      "Billing"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/quiz-results",
    "title": "Quiz results",
    "description": "Attempt history, pass status, score trends, explanations, retakes, and course completion gates.",
    "tags": [
      "Attempts",
      "Scores",
      "Retakes",
      "Progress"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/recommendations",
    "title": "Recommendations",
    "description": "Personalized course, product, consultant, and learning-path suggestions based on activity.",
    "tags": [
      "AI",
      "Learning path",
      "Recently viewed",
      "Saved"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/security",
    "title": "Security",
    "description": "Two-factor authentication, trusted devices, connected accounts, active sessions, and account deletion controls.",
    "tags": [
      "2FA",
      "Devices",
      "Sessions",
      "Privacy"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/subscriptions",
    "title": "Subscriptions",
    "description": "Plan status, renewals, invoices, saved payment methods, upgrades, downgrades, and cancellation.",
    "tags": [
      "Plans",
      "Invoices",
      "Renewals",
      "Billing"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/support",
    "title": "Support tickets",
    "description": "Create tickets, attach files, track staff replies, update priorities, and review resolutions.",
    "tags": [
      "Tickets",
      "Attachments",
      "Replies",
      "Resolution"
    ],
    "role": "dashboard"
  },
  {
    "path": "/dashboard/wishlist",
    "title": "Wishlist",
    "description": "Saved courses, products, consultants, bundle recommendations, and price-drop notifications.",
    "tags": [
      "Saved items",
      "Recommendations",
      "Notifications"
    ],
    "role": "dashboard"
  },
  {
    "path": "/instructor/affiliates",
    "title": "Affiliate recruitment",
    "description": "Invite affiliates, set commission rates, review conversions, and manage course campaigns.",
    "tags": [
      "Recruit",
      "Commissions",
      "Campaigns",
      "Conversions"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/announcements",
    "title": "Announcements",
    "description": "Send course announcements, mark important updates, queue emails, and track delivery.",
    "tags": [
      "Course updates",
      "Email",
      "Important",
      "Delivery"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/assignments",
    "title": "Assignment manager",
    "description": "Create assignments, configure due dates, grade submissions, add feedback, and export results.",
    "tags": [
      "Create",
      "Grade",
      "Feedback",
      "Export"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/co-instructors",
    "title": "Co-instructors",
    "description": "Invite collaborators, assign course permissions, split responsibilities, and audit edits.",
    "tags": [
      "Invites",
      "Permissions",
      "Roles",
      "Audit"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/coupons",
    "title": "Coupon generator",
    "description": "Create percentage or fixed discounts, usage limits, validity windows, and campaign reports.",
    "tags": [
      "Discounts",
      "Campaigns",
      "Limits",
      "Reports"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/imports",
    "title": "Course import",
    "description": "Import outlines, lessons, quizzes, resources, and students from CSV, JSON, or other platforms.",
    "tags": [
      "CSV",
      "JSON",
      "Lessons",
      "Students"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/live-classes",
    "title": "Live classes",
    "description": "Schedule Zoom, Meet, or LiveKit classes with reminders, recordings, attendance, and resources.",
    "tags": [
      "Schedule",
      "Meetings",
      "Recordings",
      "Attendance"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/payouts",
    "title": "Instructor payouts",
    "description": "Earnings, withdrawals, payout methods, tax documents, transaction history, and wallet status.",
    "tags": [
      "Earnings",
      "Withdrawals",
      "Tax",
      "Wallet"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/reports",
    "title": "Instructor reports",
    "description": "Export revenue, student progress, engagement, quiz performance, and review analytics.",
    "tags": [
      "CSV",
      "PDF",
      "Revenue",
      "Engagement"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/reviews",
    "title": "Instructor reviews",
    "description": "Respond to learner reviews, monitor ratings, and route moderation flags to admins.",
    "tags": [
      "Ratings",
      "Replies",
      "Moderation"
    ],
    "role": "instructor"
  },
  {
    "path": "/instructor/students",
    "title": "Student management",
    "description": "Roster, progress, drop-off risk, certificates, messaging, announcements, and quiz performance.",
    "tags": [
      "Roster",
      "Progress",
      "Messages",
      "Certificates"
    ],
    "role": "instructor"
  },
  {
    "path": "/seller/analytics",
    "title": "Seller analytics",
    "description": "Conversion, clicks, reviews, revenue, product recommendations, and affiliate impact.",
    "tags": [
      "Conversion",
      "Revenue",
      "Reviews"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/api",
    "title": "Seller API",
    "description": "API keys, product feeds, webhook events, external integrations, logs, and rate limits.",
    "tags": [
      "Keys",
      "Feeds",
      "Webhooks",
      "Limits"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/coupons",
    "title": "Coupons and discounts",
    "description": "Campaigns, flash sales, bundles, affiliate codes, usage limits, and conversion reporting.",
    "tags": [
      "Flash sales",
      "Bundles",
      "Codes",
      "Reports"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/customers",
    "title": "Customer management",
    "description": "Customer history, messages, segments, review status, email campaigns, and support context.",
    "tags": [
      "Segments",
      "Messages",
      "Campaigns",
      "Reviews"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/digital-downloads",
    "title": "Digital downloads",
    "description": "File delivery, license keys, download limits, watermarking, access revocation, and analytics.",
    "tags": [
      "Files",
      "Licenses",
      "Limits",
      "Watermarking"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/disputes",
    "title": "Disputes",
    "description": "Dispute intake, evidence, buyer conversations, admin decisions, refunds, and chargeback records.",
    "tags": [
      "Evidence",
      "Admin",
      "Refunds",
      "Chargebacks"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/inventory",
    "title": "Inventory",
    "description": "Stock tracking, variants, SKU management, low-stock alerts, restock requests, and physical dimensions.",
    "tags": [
      "Stock",
      "Variants",
      "SKU",
      "Alerts"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/orders",
    "title": "Seller orders",
    "description": "Order fulfillment, digital delivery, refund handling, invoices, and payout attribution.",
    "tags": [
      "Fulfillment",
      "Refunds",
      "Delivery"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/returns",
    "title": "Returns",
    "description": "Return requests, refund eligibility, physical product status, digital exceptions, and customer messages.",
    "tags": [
      "Requests",
      "Refunds",
      "Shipping",
      "Messages"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/reviews",
    "title": "Product reviews",
    "description": "Respond to reviews, analyze ratings, verify purchases, flag abuse, and surface product insights.",
    "tags": [
      "Responses",
      "Ratings",
      "Verified",
      "Flags"
    ],
    "role": "seller"
  },
  {
    "path": "/seller/settings",
    "title": "Store settings",
    "description": "Branding, policies, shipping zones, carriers, payment preferences, API access, and compliance.",
    "tags": [
      "Brand",
      "Policies",
      "Shipping",
      "API"
    ],
    "role": "seller"
  },
  {
    "path": "/admin/users",
    "title": "Platform users",
    "description": "Manage user accounts",
    "tags": [
      "Users"
    ],
    "role": "admin"
  }
];
