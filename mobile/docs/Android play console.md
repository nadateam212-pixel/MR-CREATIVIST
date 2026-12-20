# MR Creativist ? Google Play Console submission

**Release:** 1.0.4 (version code 5)  
**Package:** `ca.mrcreativist.app`  
**Default language:** English (United States)  
**App type:** App  
**Category:** Education (recommended based on course and learning features)  
**Pricing:** Free to download; some content and marketplace items may cost money.  
**Target SDK:** Android 16 / API 36. **Minimum SDK:** API 24.  
**Developer name:** Enter the exact verified developer or organization name on your Play account.

## Store listing

### App name
MR Creativist

### Short description
Learn creative skills, discover jobs, shop resources and create with AI.

### Full description
MR Creativist connects learning, creativity and professional opportunities in one app.

LEARN AND DEVELOP SKILLS
Explore courses, browse lessons and curricula, preview learning content, and follow your learning progress.

DISCOVER CREATIVE OPPORTUNITIES
Browse jobs, freelancers, businesses and creative services. Explore profiles and find people with the skills you need.

SHOP AND CREATE
Discover marketplace products and creative resources. View product information, seller contacts and available delivery options.

CONNECT AND COLLABORATE
Manage your profile, explore contacts, send messages and stay informed through notifications.

CREATE WITH AI
Use MR Creativist AI tools to brainstorm, draft content, plan projects and explore creative ideas. Review generated results before using them.

Your account connects your learning, work and creative activity across MR Creativist.

## Contact and policy URLs

- Website: https://mrcreativist.ca/
- Support/contact: https://mrcreativist.ca/contact
- Privacy policy: https://mrcreativist.ca/privacy
- Terms and conditions: https://mrcreativist.ca/terms
- Account deletion: https://mrcreativist.ca/delete-account
- Refund policy: https://mrcreativist.ca/refund-policy
- Support email: enter the current verified support mailbox managed by MR Creativist.

The privacy and terms pages are drafted from the current app features. Confirm the legal operator, actual retention practices, processor list, and support contact before submission. The account-deletion page records verified requests in the admin queue; the operator must complete deletion and any legally required retention.

## App access

Select **All or some functionality is restricted**. Provide the dedicated reviewer credentials from `play-reviewer-access.txt`, privately in the Play Console App access form.

Instructions for reviewer: Open the app, skip or complete the introduction, select Sign in, enter the provided email and password, and select Sign in. The dedicated reviewer account is an ordinary verified client account. It has a narrowly scoped reusable sign-in exception in the updated backend. The active production service must run that backend before reviewer access is ready.

Additional restricted seller/instructor/admin features are role-based. Provide separate authorized demo roles if the reviewer must inspect them. Do not use production administrator credentials.

## Store graphics

- App icon: `play-console-assets/play-store-icon-512.png` ? 512 ? 512 PNG.
- Feature graphic: `play-console-assets/feature-graphic-1024x500.png` ? 1024 ? 500, no transparency.
- Phone screenshots: up to eight screenshots, portrait 9:16 preferred, PNG/JPEG, each side 320?3840 px, each under 8 MB.
- Do not use annotated screenshots or fictitious reviews. Show features actually present in the submitted Android build.
- Tablet screenshots should be captured separately if large-screen distribution is included.

## App content and Data safety

Complete these sections from the actual shipping app and the verified processor configuration:

| Form | Proposed response / action |
| --- | --- |
| Privacy policy | Use the public privacy URL above |
| App access | Restricted features; supply reusable reviewer credentials |
| Ads | Review whether third-party ad networks are actually present. The app currently shows own-platform promotional banners; declare ads according to the actual implementation. |
| Content ratings | Complete IARC truthful questionnaire. Marketplace listings, job postings, profiles, messaging and AI-generated content may include user-generated content. |
| Target audience | Set the age groups that the developer actually supports; review children and families requirements if any under-13 group is selected. |
| Data collection | Name, email, user identifiers, optional phone, profile photos/media, messages, AI prompts, purchase/order information, learning activity, device/session information and analytics where enabled. |
| Data sharing | Review Firebase, email delivery, hosting, payment providers, analytics and AI processors and applicable Google definitions. |
| Security | Confirm HTTPS in production and authenticated endpoints; do not claim independent security certifications. |
| Delete data | Account deletion URL above, and in-app path Profile > Help & settings > Delete account. Maintain a documented deletion response workflow. |
| Financial features | Review marketplace, payment provider and wallet-related declarations; wallet UI is PWA-only, native purchases remain relevant. |
| Government apps, news, health, donations | Answer according to the app's actual scope and current features. |
| User-generated content and AI | Review moderation, reporting, blocking, terms acceptance and safeguards for generated content. |

## Payments and policy readiness

Paid digital courses, downloadable assets and any paid in-app AI features generally require Google Play Billing unless an applicable authorized exception exists. Current native external payment flows need a Play Billing integration or a policy-compliant consumption-only release for digital content. Physical goods use appropriate external payment methods. Resolve this before production submission.

## Release and publishing checklist

1. Create app, select English, App, Free; acknowledge policies.
2. Complete app access, ads, target audience, content rating, Data safety, privacy, deletion and any financial/AI declarations.
3. Enter store listing name, short and long descriptions, category, contact details and graphics.
4. Configure Play App Signing using the existing upload certificate. Keep the signing key private.
5. Upload the signed AAB under the correct release track; package name must be `ca.mrcreativist.app`.
6. Set release name `1.0.4`. Release notes: Refreshed navigation, learning and marketplace design, account sign-in and support, AI chat controls and account-deletion access.
7. If this is a new personal developer account created after November 13, 2023, complete the required closed test with at least 12 continuously opted-in testers for 14 days before requesting production access.
8. Resolve Play Console warnings and policy items, confirm live policy and reviewer URLs, then submit for review.
9. Select release countries and distribution settings appropriate to the business, and review pricing and merchant setup if relevant.
10. Publish only after reviewer access, account deletion processing, payment compliance, content moderation and the final release build are ready.

## Official references

- Store setup: https://support.google.com/googleplay/android-developer/answer/9859152
- Preview asset requirements: https://support.google.com/googleplay/android-developer/answer/9866151
- Account deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- App access reviewer details: https://support.google.com/googleplay/android-developer/answer/15748846
- User data: https://support.google.com/googleplay/android-developer/answer/10144311
- Target API: https://support.google.com/googleplay/android-developer/answer/11926878
- Testing requirements: https://support.google.com/googleplay/android-developer/answer/14151465
- Payments policy: https://support.google.com/googleplay/android-developer/answer/10281818


## Reviewer credentials

Private credentials are stored in the local Play Console submission document and are entered in the Play Console App access form.

## Prepared visual assets

All eight phone previews are 1215 ? 2160 PNG files generated from the React Native Web rendering at phone viewport size. Verify on a physical Android device before store publication; emulator acceleration was unavailable on this computer. The feature graphic and icon match Play dimensions.

- [Play Store assets ZIP](../../output/MR-Creativist-Play-Console-Assets.zip)
- [Screenshot gallery contact sheet](play-console-assets/preview-contact-sheet.png)

## Final signed release artifact

- [MR Creativist 1.0.4 signed AAB](../../output/MR-Creativist-1.0.4-signed.aab)
- Version code 5; target SDK 36; existing MR Creativist signing key.
- SHA-256: 0875BB461BE664C10E3BC0FA011DEA9D6B4BDA1035A55BAC05D51C2C948D0F6F
- Signature verified; four native architecture libraries included.
- Source diff: ../mobile/docs/CODE_DIFF_BATCH_7.patch
