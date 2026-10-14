# IntouchPay / MTN MoMo Integration Audit

Audit date: 2026-07-27

## Executive result

All four IntouchPay operations are reachable from the DirectAdmin server:
`RequestPayment`, `RequestDeposit`, `GetTransactionStatus`, and `GetBalance`.
The production source IP is allowlisted.

The money-movement failure was an API-field mismatch. The PDF parameter tables
say `mobilephoneno`, but the provider's examples and live gateway require
`mobilephone`. Sending `mobilephoneno` caused code `3000` with the raw message
`Missing Mobile Phone Information`. A controlled `mobilephone` request
immediately produced the MTN approval flow and completed after approval.

The only production source IP that belongs on the MR Creativist allowlist is:

- `69.10.42.26` - current DirectAdmin server, confirmed by the
  `myhosting2.zubahost.com` reverse-DNS record and the IntouchPay rejection.

The retired hosting server and local development address must not be added to
the merchant allowlist.

Cloudflare public addresses (`104.21.28.161`, `172.67.170.237`) are inbound
reverse-proxy addresses and must not be submitted as the application server's
outbound IntouchPay allowlist addresses.

## Specification checklist

The complete 15-page `INTOUCH.pdf` was text-extracted and visually reviewed.

- Base host: `https://www.intouchpay.co.rw`
- Receive payment: form POST `/api/requestpayment/`
- Send payment: form POST `/api/requestdeposit/`
- Status: JSON POST `/api/gettransactionstatus/`
- Balance: form POST `/api/getbalance/`
- Timestamp: UTC `yyyyMMddHHmmss`
- Password: lowercase SHA-256 hex of
  `username + accountno + partnerpassword + timestamp`
- Phone field: `mobilephone`. The PDF tables say `mobilephoneno`, but both
  provider examples use `mobilephone`, the historical accepted request used
  `mobilephone`, and the 2026-07-27 live gateway test proved that
  `mobilephoneno` is rejected.
- Receive success lifecycle: `1000` pending, callback `01` completed
- Deposit completion: `2001`
- Status lookup requires both `requesttransactionid` and `transactionid`
- Callback body may wrap fields inside `jsonpayload`
- Callback acknowledgement: HTTP 200 JSON with `message`, `success`, and
  `request_id`
- The document permits HTTP Basic Auth on callback delivery.

## Code corrections made

- Both money-movement APIs now send `mobilephone`.
- Endpoint-specific provider messages take precedence over the shared response
  code table. Code `3000` is no longer incorrectly displayed as a missing
  transaction ID when the provider actually reports a missing phone.
- A missing provider transaction ID is no longer presented as a pending MTN
  prompt.
- Provider `transactionid`, `referenceid`, request ID, response code, and raw
  response data are stored for reconciliation.
- The wallet Sync action now polls IntouchPay for the signed-in user's pending
  MTN transactions and finalizes successful or failed records.
- User-facing deposit and checkout messages preserve IntouchPay's instruction.
  If no popup appears, the user can dial `*182*7*1#`, select the pending
  approval, and enter the MTN MoMo PIN.
- Earnings withdrawal validates the MTN Rwanda number before sending.
- A `1000` callback now remains pending instead of being marked failed.
- Callback completion verifies a provider transaction ID against the ID stored
  on the original request when both are present.
- Missing callback response codes are rejected rather than treated as failures.
- Optional timing-safe HTTP Basic Auth was added for provider callbacks through
  `INTOUCH_CALLBACK_USERNAME` and `INTOUCH_CALLBACK_PASSWORD`.
- Callback bodies above 64 KiB are rejected.
- Callback processing failures return HTTP 500 instead of a false HTTP 200
  success, allowing provider retry behavior.
- Regression coverage was added for pending status and callback authentication,
  success acknowledgement, and transient failure responses.

## Hosting decision

DirectAdmin is the only supported production panel. The retired hosting proxy,
fallback configuration, deployment scripts, generated package, provider
address, and secret were removed from the current project. IntouchPay calls are
sent directly from the Node application.

## Verification evidence

- Full test suite: 7 files, 20 tests passed.
- TypeScript check: passed.
- Production Next.js build: passed.
- Full lint with zero warnings: passed.
- Production callback readiness GET: HTTP 200.
- Production `/api/health`: HTTP 200; Intouch credentials and callback are
  configured; current mode is `direct`.
- Live receive test: FRW 500, provider code `1000`, real MTN prompt received
  and approved, final status code `01`, reference `29467674981`.
- Live send/payout test: FRW 500 returned to the tested number, provider and
  final status code `2001`, reference `29467789074`, transaction
  `01KYHXNN51CQYGQ6HTP9RKVKFR`.
- Signed balance check after both tests: HTTP 200, FRW 9,464. The difference
  from the pre-test FRW 9,779 balance is attributable to the configured
  withdrawal/channel charges and should be confirmed with IntouchPay.
- Live DirectAdmin release:
  `directadmin-live-20260727T140134Z`.

## Provider configuration to retain

If IntouchPay changes or resets the merchant configuration, send:

> Please retain outbound IP address 69.10.42.26 for the MR Creativist
> IntouchPay account for RequestPayment, RequestDeposit,
> GetTransactionStatus, and GetBalance. Our callback is
> https://mrcreativist.ca/api/intouchpay/callback. Please confirm the minimum
> and maximum amounts, bulk-payment service ID 1, MTN Rwanda route, and the
> exact fee charged when `withdrawcharge=1`.
