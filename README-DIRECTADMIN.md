# MR Creativist DirectAdmin Hosting

This project is configured to run as a DirectAdmin Node.js application with
Next.js standalone output.

## Build Package

```bash
npm install
npm run build:directadmin
```

The deployable app is created at:

```txt
dist/directadmin/app
```

Upload that directory as the DirectAdmin Node.js application root. The start file is:

```txt
directadmin-start.mjs
```

## Production Environment

Copy `.env.directadmin.example` to the environment file used by DirectAdmin and set real secrets. Critical values:

```txt
AUTH_URL=https://mrcreativist.ca
NEXTAUTH_URL=https://mrcreativist.ca
NEXT_PUBLIC_APP_URL=https://mrcreativist.ca
DIRECTADMIN_MEDIA_DIR=/home/mrcreati/domains/mrcreativist.ca/public_html/uploads
DIRECTADMIN_MEDIA_PUBLIC_URL=/uploads
INTOUCH_CALLBACK_URL=https://mrcreativist.ca/api/intouchpay/callback
PAYPAL_MODE=live
SMTP_HOST=mail.mrcreativist.ca
```

Product image uploads prefer DirectAdmin storage. Cloudinary can stay enabled for other media fallback.

## DirectAdmin Public Files

Create this folder and keep it writable by the Node.js app:

```txt
/home/mrcreati/domains/mrcreativist.ca/public_html/uploads
```

Add an `.htaccess` inside `public_html/uploads` that disables script execution:

```apache
Options -Indexes
<FilesMatch "\.(php|phtml|phar|cgi|pl|py|sh)$">
Require all denied
</FilesMatch>
```

## IntouchPay

Run IntouchPay directly from the DirectAdmin-hosted app. Ask IntouchPay to
allowlist only the DirectAdmin server outbound IP `69.10.42.26`. The app
supports:

- RequestPayment for deposits into MR Creativist.
- RequestDeposit for withdrawals/payouts.
- GetBalance for admin balance checks.
- GetTransactionStatus for polling and reconciliation.
- Callback handling at `/api/intouchpay/callback`.

## Optional SSH Deploy

Set these locally and run:

```bash
npm run deploy:directadmin
```

Required:

```txt
DIRECTADMIN_SSH_HOST
DIRECTADMIN_SSH_USER
DIRECTADMIN_REMOTE_APP_DIR
```

Use `69.10.42.26` for `DIRECTADMIN_SSH_HOST`. The
`myhosting2.zubahost.com` hostname is proxied by Cloudflare and is not the SSH
origin.

Optional:

```txt
DIRECTADMIN_REMOTE_BACKUP_DIR=/home/mrcreati/backups/mr-creativist
DIRECTADMIN_DATABASE_BACKUP_COMMAND=your-non-interactive-mariadb-backup-command
DIRECTADMIN_DISABLE_PUBLIC_DIRS=/home/DIRECTADMIN_USER/domains/mrcreativist.ca/public_html/old-app
DIRECTADMIN_RESTART_COMMAND=your-directadmin-node-restart-command
```

The deploy command creates a timestamped application archive before uploading.
Set `DIRECTADMIN_DATABASE_BACKUP_COMMAND` to the account's tested DirectAdmin or
MariaDB backup command to make database backup a required pre-deployment step.

Only explicit paths in `DIRECTADMIN_DISABLE_PUBLIC_DIRS` are hidden; the script
will not guess or delete existing public projects.
