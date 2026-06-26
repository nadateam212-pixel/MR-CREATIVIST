# MR Creativist Next.js

Clean Next.js App Router rewrite of the legacy PHP project.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Auth.js / NextAuth v5 credentials auth
- MongoDB Atlas
- Mongoose
- Vitest + React Testing Library

## Quick Start

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL`.
3. Run `npm install`.
4. Seed MongoDB with `npm run db:seed`.
5. Start the app with `npm run dev`.

## cPanel Production Checklist

- Build the deployable standalone app with `npm run build:cpanel`.
- Host `dist/cpanel/app` as the cPanel Node.js application root with `server.js` as the start file.
- Set `AUTH_URL`, `NEXTAUTH_URL`, and `NEXT_PUBLIC_APP_URL` to `https://mrcreativist.ca`.
- Set `CPANEL_MEDIA_DIR=/home/CPANEL_USER/public_html/uploads` and keep that folder writable.
- Set `CPANEL_MEDIA_PUBLIC_URL=/uploads` so product images are served directly from cPanel.
- Set IntouchPay direct mode on cPanel: `INTOUCH_USE_PROXY=false` and `INTOUCH_CALLBACK_URL=https://mrcreativist.ca/api/intouchpay/callback`.
- Ask IntouchPay to allowlist the cPanel server outbound IP for balance, requestpayment, requestdeposit, and status checks.
- Set PayPal live credentials and `PAYPAL_MODE=live` before accepting real PayPal payments.
- Set either `RESEND_API_KEY` plus a verified sender, or SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_PORT`, `EMAIL_FROM`) so OTP and password reset emails reach users.
- In Firebase Console, add `mrcreativist.ca` and `www.mrcreativist.ca` under Authentication -> Settings -> Authorized domains.
- Enable the Google provider in Firebase Authentication.
- Add `FIREBASE_SERVICE_ACCOUNT_JSON` only if server push notifications should be sent from the app.
- Check `/api/auth/firebase/status` after deployment. It should say `googleAuthReady: true`.
- Check `/api/auth/email/status` after deployment. It should say `canSend: true`.
- Check `/api/health?deep=1` after deployment for MongoDB, email, media, and runtime readiness.

See [README-CPANEL.md](README-CPANEL.md) for the cPanel package/deploy runbook.

Seeded admin credentials:

- Email: `admin@mrcreativist.com`
- Password: `MrCreativist@12!2026@`

## Structure

The project intentionally contains no PHP files or legacy MVC structure. All app code lives in the modern Next.js layout:

- `app/` for routes, layouts, server actions, and route handlers
- `components/` for reusable UI, forms, and layout primitives
- `lib/` for auth-adjacent utilities, database access, validation, and API helpers
- `models/` for Mongoose schemas
- `scripts/seed.js` for MongoDB seed data
- `types/` for shared TypeScript declarations
- `hooks/` for client hooks
