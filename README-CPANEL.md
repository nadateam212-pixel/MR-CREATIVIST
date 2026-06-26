# MR Creativist cPanel Hosting

This project is configured to run as a cPanel Node.js application with Next.js standalone output.

## Build Package

```bash
npm install
npm run build:cpanel
```

The deployable app is created at:

```txt
dist/cpanel/app
```

Upload that directory as the cPanel Node.js application root. The start file is:

```txt
cpanel-start.mjs
```

## Production Environment

Copy `.env.cpanel.example` to the environment file used by cPanel and set real secrets. Critical values:

```txt
AUTH_URL=https://mrcreativist.ca
NEXTAUTH_URL=https://mrcreativist.ca
NEXT_PUBLIC_APP_URL=https://mrcreativist.ca
CPANEL_MEDIA_DIR=/home/CPANEL_USER/public_html/uploads
CPANEL_MEDIA_PUBLIC_URL=/uploads
INTOUCH_USE_PROXY=false
INTOUCH_CALLBACK_URL=https://mrcreativist.ca/api/intouchpay/callback
PAYPAL_MODE=live
SMTP_HOST=mail.mrcreativist.ca
```

Product image uploads prefer cPanel storage. Cloudinary can stay enabled for other media fallback.

## cPanel Public Files

Create this folder and keep it writable by the Node.js app:

```txt
/home/CPANEL_USER/public_html/uploads
```

Add an `.htaccess` inside `public_html/uploads` that disables script execution:

```apache
Options -Indexes
<FilesMatch "\.(php|phtml|phar|cgi|pl|py|sh)$">
Require all denied
</FilesMatch>
```

## IntouchPay

Run IntouchPay directly from the cPanel-hosted app. Ask IntouchPay to allowlist the cPanel server outbound IP. The app already supports:

- RequestPayment for deposits into MR Creativist.
- RequestDeposit for withdrawals/payouts.
- GetBalance for admin balance checks.
- GetTransactionStatus for polling and reconciliation.
- Callback handling at `/api/intouchpay/callback`.

Keep the PHP proxy only as an optional cPanel fallback if direct Node traffic is not approved yet.

## Optional SSH Deploy

Set these locally and run:

```bash
npm run deploy:cpanel
```

Required:

```txt
CPANEL_SSH_HOST
CPANEL_SSH_USER
CPANEL_REMOTE_APP_DIR
```

Optional:

```txt
CPANEL_DISABLE_PUBLIC_DIRS=/home/CPANEL_USER/public_html/old-app,/home/CPANEL_USER/public_html/test
CPANEL_RESTART_COMMAND=your-cpanel-node-restart-command
```

Only explicit paths in `CPANEL_DISABLE_PUBLIC_DIRS` are hidden; the script will not guess or delete existing public projects.
