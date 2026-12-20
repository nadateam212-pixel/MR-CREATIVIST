# API integration matrix

Discovered endpoints and authentication indicators. See screen inventory for usage and outstanding parity.

| Endpoint | Methods | Auth indicator |
|---|---|---|
| `/api/account/applications` | GET, POST | Web session / inspect |
| `/api/account/roles` | GET, PATCH | Web session / inspect |
| `/api/admin/[resource]` | GET, POST, PATCH, DELETE | Web session / inspect |
| `/api/admin/account-applications` | GET, PATCH | Web session / inspect |
| `/api/admin/backups` | GET, POST | Inspect handler / re-export |
| `/api/admin/certificates` | POST, PATCH | Web session / inspect |
| `/api/admin/courses/[courseId]/access` | GET, POST, DELETE | Bearer or web session |
| `/api/admin/health` | GET | Inspect handler / re-export |
| `/api/admin/payments/[transactionId]/bill` | GET | Web session / inspect |
| `/api/admin/payments/[transactionId]` | GET | Web session / inspect |
| `/api/admin/payments/balance` | GET | Web session / inspect |
| `/api/admin/payments` | GET, POST | Web session / inspect |
| `/api/admin/payments/send` | POST | Web session / inspect |
| `/api/admin/payments/status` | POST | Web session / inspect |
| `/api/admin/users/[userId]/password-reset` | POST | Web session / inspect |
| `/api/admin/users/[userId]/roles` | PATCH | Web session / inspect |
| `/api/admin/users/bulk` | POST | Web session / inspect |
| `/api/admin/webhooks` | GET, POST | Inspect handler / re-export |
| `/api/admin/workspace` | GET, PATCH | Web session / inspect |
| `/api/affiliate/clicks` | GET, POST | Inspect handler / re-export |
| `/api/affiliate/earnings` | GET, POST | Inspect handler / re-export |
| `/api/affiliate/links` | GET, POST | Inspect handler / re-export |
| `/api/affiliate` | GET, POST | Inspect handler / re-export |
| `/api/ai/course-quiz` | POST | Web session / inspect |
| `/api/ai-tools/[toolId]` | GET, PUT, DELETE | Bearer or web session |
| `/api/ai-tools/blog` | POST | Inspect handler / re-export |
| `/api/ai-tools/code` | POST | Inspect handler / re-export |
| `/api/ai-tools/course` | POST | Inspect handler / re-export |
| `/api/ai-tools/demo` | POST | Inspect handler / re-export |
| `/api/ai-tools/email` | POST | Inspect handler / re-export |
| `/api/ai-tools/image` | POST | Inspect handler / re-export |
| `/api/ai-tools/product` | POST | Inspect handler / re-export |
| `/api/ai-tools` | GET, POST | Bearer or web session |
| `/api/ai-tools/seo` | POST | Inspect handler / re-export |
| `/api/ai-tools/social` | POST | Inspect handler / re-export |
| `/api/ai-tools/text` | POST | Inspect handler / re-export |
| `/api/ai-tools/video` | POST | Inspect handler / re-export |
| `/api/analytics/exports` | GET, POST | Inspect handler / re-export |
| `/api/analytics` | GET, POST | Inspect handler / re-export |
| `/api/auth/[...nextauth]` | Inspect | Inspect handler / re-export |
| `/api/auth/email/status` | GET | Inspect handler / re-export |
| `/api/auth/firebase/status` | GET | Inspect handler / re-export |
| `/api/auth/login/start` | POST | Inspect handler / re-export |
| `/api/auth/register` | POST | Inspect handler / re-export |
| `/api/auth/verify` | POST | Inspect handler / re-export |
| `/api/blog` | GET, POST | Inspect handler / re-export |
| `/api/certificates/pdf` | GET | Inspect handler / re-export |
| `/api/certificates` | GET, POST | Web session / inspect |
| `/api/certificates/verify` | GET, POST | Inspect handler / re-export |
| `/api/checkout/course` | POST | Web session / inspect |
| `/api/consulting/[serviceId]` | GET, PUT, DELETE | Bearer or web session |
| `/api/consulting/bookings` | GET, POST | Inspect handler / re-export |
| `/api/consulting/consultants` | GET | Inspect handler / re-export |
| `/api/consulting` | GET, POST | Bearer or web session |
| `/api/consulting/sessions/[sessionId]` | GET | Web session / inspect |
| `/api/contact` | GET, POST | Bearer or web session |
| `/api/courses/[courseId]/assignments` | GET, POST | Web session / inspect |
| `/api/courses/[courseId]/certificate` | POST | Web session / inspect |
| `/api/courses/[courseId]/community` | GET, POST, PATCH, DELETE | Web session / inspect |
| `/api/courses/[courseId]/engagement` | GET, POST | Web session / inspect |
| `/api/courses/[courseId]/enroll` | POST | Web session / inspect |
| `/api/courses/[courseId]/progress` | GET, POST | Web session / inspect |
| `/api/courses/[courseId]/quiz` | GET, POST | Web session / inspect |
| `/api/courses/[courseId]` | GET, PUT, DELETE | Bearer or web session |
| `/api/courses/categories` | GET | Inspect handler / re-export |
| `/api/courses` | GET, POST | Bearer or web session |
| `/api/crud/[resource]` | GET, POST, PUT, PATCH, DELETE | Inspect handler / re-export |
| `/api/enrollments` | GET, POST | Web session / inspect |
| `/api/exchange-rate` | GET | Inspect handler / re-export |
| `/api/freelancers/[profileId]` | GET, PUT, DELETE | Bearer or web session |
| `/api/freelancers` | GET, POST | Bearer or web session |
| `/api/gigs/[gigId]` | GET, PUT, DELETE | Bearer or web session |
| `/api/gigs/request` | POST | Web session / inspect |
| `/api/gigs` | GET, POST | Bearer or web session |
| `/api/health` | GET | Inspect handler / re-export |
| `/api/internal/reconcile-commerce` | POST | Inspect handler / re-export |
| `/api/intouchpay/callback` | POST, GET | Inspect handler / re-export |
| `/api/jobs/[jobId]` | GET, PATCH, DELETE | Bearer or web session |
| `/api/jobs` | GET, POST | Bearer or web session |
| `/api/marketplace/[...path]` | GET, POST | Inspect handler / re-export |
| `/api/marketplace/cart` | GET, POST | Inspect handler / re-export |
| `/api/marketplace/checkout` | POST | Inspect handler / re-export |
| `/api/marketplace/products/[productId]` | DELETE, GET, PUT | Inspect handler / re-export |
| `/api/marketplace/products` | GET, POST | Inspect handler / re-export |
| `/api/media/[kind]/[mediaId]` | GET | Inspect handler / re-export |
| `/api/messages` | GET, POST | Bearer or web session |
| `/api/mobile/admin/dashboard` | GET | Bearer or web session |
| `/api/mobile/auth/login` | POST | Inspect handler / re-export |
| `/api/mobile/auth/logout` | POST | Inspect handler / re-export |
| `/api/mobile/auth/me` | GET | Bearer or web session |
| `/api/mobile/auth/refresh` | POST | Inspect handler / re-export |
| `/api/mobile/auth/register` | POST | Inspect handler / re-export |
| `/api/mobile/auth/verify` | POST | Inspect handler / re-export |
| `/api/mobile/checkout/product` | POST | Bearer or web session |
| `/api/mobile/dashboard` | GET | Bearer or web session |
| `/api/mobile/messages` | GET, POST | Inspect handler / re-export |
| `/api/mobile/studio/instructor` | GET | Bearer or web session |
| `/api/mobile/studio/seller` | GET | Bearer or web session |
| `/api/mobile/upload` | GET, POST | Inspect handler / re-export |
| `/api/mobile/wallet` | GET, POST | Inspect handler / re-export |
| `/api/multimedia-projects/[projectId]` | GET, PUT, DELETE | Bearer or web session |
| `/api/multimedia-projects` | GET, POST | Bearer or web session |
| `/api/newsletter` | POST | Inspect handler / re-export |
| `/api/notifications/push/subscribe` | POST, DELETE | Web session / inspect |
| `/api/notifications` | GET | Web session / inspect |
| `/api/orders` | GET, POST | Web session / inspect |
| `/api/payments/paypal` | GET, POST | Inspect handler / re-export |
| `/api/payments` | GET, POST | Inspect handler / re-export |
| `/api/payments/stripe/create-payment` | POST | Inspect handler / re-export |
| `/api/payments/stripe/webhook` | POST | Inspect handler / re-export |
| `/api/posts/[postId]` | GET, PATCH, DELETE | Bearer or web session |
| `/api/posts` | GET, POST | Bearer or web session |
| `/api/products/[productId]` | GET, PUT, DELETE | Bearer or web session |
| `/api/products` | GET, POST | Bearer or web session |
| `/api/profile` | GET, PATCH | Web session / inspect |
| `/api/profile/verify` | POST | Web session / inspect |
| `/api/search` | GET | Inspect handler / re-export |
| `/api/shops/[shopId]` | GET, PATCH, DELETE | Bearer or web session |
| `/api/shops` | GET, POST | Bearer or web session |
| `/api/social/follow` | POST | Web session / inspect |
| `/api/support/replies` | GET, POST | Inspect handler / re-export |
| `/api/support` | GET, POST | Inspect handler / re-export |
| `/api/support/tickets` | GET, POST | Inspect handler / re-export |
| `/api/upload` | GET, POST | Bearer or web session |
| `/api/uploads/[assetId]` | GET, DELETE | Web session / inspect |
| `/api/users` | GET, POST | Bearer or web session |
| `/api/wallet` | GET, POST | Bearer or web session |
| `/api/wallet/transactions` | GET, POST | Web session / inspect |
| `/api/wallet/withdrawals` | GET, POST | Web session / inspect |
| `/api/webhooks` | GET, POST | Inspect handler / re-export |
| `/api/withdraw` | GET, POST | Web session / inspect |
| `/api/workspace` | GET, POST | Web session / inspect |

## Mobile integration changes

- `GET /api/mobile/account`: authenticated owner-scoped orders, bookings, enrollments, certificates.
- `GET /api/mobile/learning/[courseId]`: restricted curriculum and progress; unenrolled accounts receive metadata only.
- Shared bearer/web adapters: profile, notifications, account roles, workspace, admin workspace, gig requests and management, course enrollment/progress/quiz/assignments, consultation booking.
- Payment, upload, messages, dashboard, instructor and seller endpoints continue to use the existing server.
- Deployment of the new backend adapters is required before the production mobile client can use them.

- `POST /api/mobile/auth/recover` and `POST /api/mobile/auth/reset`: existing password-reset service and mobile session revocation.
- Mobile login requests configured OTP with opt-in compatibility for older clients.
- Course/product/gig normalizers include unformatted prices to avoid NaN and rounding on mobile edits.

- `GET /api/mobile/contracts`: authenticated freelancer contract records scoped to the current account.
- Course ratings and likes use the existing course engagement API with bearer support. Upload owner types reuse the existing backend schema.

## New mobile API integrations

| Endpoint | Methods | Authorization and purpose |
|---|---|---|
| /api/mobile/checkout/quote | POST | Catalog pricing validation |
| /api/mobile/checkout/product | POST | Bearer, buyer-scoped checkout |
| /api/mobile/checkout/course | GET, POST | Bearer, published course quote, payment and current enrollment |
| /api/mobile/orders/[id] | GET | Bearer, buyer-scoped receipt |
| /api/mobile/people | GET | Public role directory |
| /api/mobile/people/[id] | GET | Published profile data |
| /api/mobile/downloads | GET | Bearer, purchased/enrolled content |
| /api/mobile/referrals | GET | Bearer, account referrals |
| /api/mobile/admin/records | GET | Bearer, admin only, catalog and finance |
| /api/account/applications | GET, POST | Web session or bearer, current account application |
| /api/admin/account-applications | GET, PATCH | Admin session or bearer |
| /api/admin/users/[userId]/roles | PATCH | Admin session or bearer |
| /api/admin/certificates | POST, PATCH | Admin session or bearer |
| /api/admin/payments/balance, /status, /send | GET, POST | Admin session or bearer; existing provider integrations |

| /api/mobile/certificates | GET, POST | Bearer, course completion validated before credential issuance |
| /api/admin/users/bulk | POST | Admin bearer or web session, protected account safeguards |
| /api/mobile/dashboard | GET | Bearer, creator-owned publication counts |
| /api/ai-tools/text | POST | Existing support assistant provider |
| /api/mobile/security | GET, DELETE | Authenticated, own active session metadata and device revocation |
